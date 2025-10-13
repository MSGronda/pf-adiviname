import { Router } from 'express';
import passport from 'passport';
import jwt from 'jsonwebtoken';
import Environment from '../environment/environment';

export class GoogleAuthController {
    public router: Router = Router();

    constructor() {
        this.init();
    }
    public init(): void {
        // = = = = = = =  Initial step for OAuth  = = = = = = =
        this.router.get(
            '/google',

            // Passport middleware for auth
            passport.authenticate('google', { scope: ['profile', 'email'] })
        );

        //  = = = = = = =  Callback once user authorized on Google's side  = = = = = = =
        this.router.get(
            '/google/callback',

            // Passport middleware for fail
            passport.authenticate('google', { failureRedirect: '/login' }), // TODO: check /login

            (req, res) => {
                const accessToken = jwt.sign(
                    { user: req.user },
                    Environment.jwtSecret,
                    { expiresIn: Environment.testing ? '30d' : '15min' } // 15 minutos (30d si estamos en testing asi no rompe las pelotas)
                );

                const refreshToken = jwt.sign(
                    { user: req.user },
                    Environment.jwtSecret,
                    { expiresIn: '7d' } // 7 dias
                );

                // Lo seteamos como un HTTP-only cookie
                // Nota: SameSite 'lax' en desarrollo (cross-origin con http) y 'none' en producción (HTTPS obligatorio)
                res.cookie('refreshToken', refreshToken, {
                    httpOnly: true,
                    secure: Environment.https,
                    sameSite: (Environment.https ? 'none' : 'lax') as any,
                    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 dias
                });

                res.redirect(`${Environment.clientUrl}/auth/success?token=${accessToken}`);
            }
        );

        //  = = = = = = =  Refresh token endpoint  = = = = = = =
        this.router.post('/refresh-token', (req, res) => {
            const refreshToken = req.cookies.refreshToken;

            if (!refreshToken) {
                res.status(401).json({
                    error: 'invalid_request',
                    error_description: 'Refresh token not found',
                });
                return;
            }

            try {
                const decoded = jwt.verify(refreshToken, Environment.jwtSecret);

                const accessToken = jwt.sign(
                    { user: (decoded as any).user },
                    Environment.jwtSecret,
                    {
                        expiresIn: '15m',
                    }
                );

                res.json({ accessToken });
            } catch (error) {
                if (error instanceof jwt.TokenExpiredError) {
                    res.status(401).json({
                        error: 'expired_token',
                        error_description: 'The refresh token has expired',
                    });
                } else {
                    res.status(401).json({
                        error: 'invalid_token',
                        error_description: 'Invalid refresh token',
                    });
                }
            }
        });

        //  = = = = = = =  Log user out  = = = = = = =
        this.router.post('/logout', (req, res) => {
            req.logout(err => {
                if (err) {
                    return res.status(500).json({ message: 'Error logging out' });
                }
                res.clearCookie('refreshToken');
                res.json({ message: 'Logged out successfully' });
            });
        });
    }
}

export const googleAuthController = new GoogleAuthController();
