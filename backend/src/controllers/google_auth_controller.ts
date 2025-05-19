import { Router } from "express";
import passport from "passport";
import jwt from "jsonwebtoken";
import Environment from "../environment/environment";

export class GoogleAuthController {
    public router: Router = Router();

    constructor() {
        this.init();
    }
    public init(): void {

        // = = = = = = =  Initial step for OAuth  = = = = = = =
        this.router.get('/google',

            // Passport middleware for auth
            passport.authenticate('google', { scope: ['profile', 'email'] })
        );

        //  = = = = = = =  Callback once user authorized on Google's side  = = = = = = =
        this.router.get('/google/callback',

            // Passport middleware for fail
            passport.authenticate('google', { failureRedirect: '/login' }),           // TODO: check /login

            (req, res) => {
                const token = jwt.sign(
                    { user: req.user },
                    Environment.jwtSecret,
                    { expiresIn: '1d' }
                );
                res.redirect(`${Environment.clientUrl}/api/auth/success?token=${token}`);       // TODO: check URL
            }
        );

        //  = = = = = = =  Log user out  = = = = = = =
        this.router.get('/logout',
            (req, res) => {
                req.logout((err) => {
                    if (err) {
                        return res.status(500).json({ message: 'Error logging out' });
                    }
                    res.clearCookie('token');
                    res.json({ message: 'Logged out successfully' });
                });
            }
        );
    }
}

export const googleAuthController = new GoogleAuthController();
