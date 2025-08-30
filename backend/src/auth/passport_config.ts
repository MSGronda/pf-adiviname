import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import Environment from '../environment/environment';
import { Express } from 'express';
import { userService } from '../services/user_service';

export class PassportConfig {
    public static configure(app: Express): void {
        // Initialize passport
        app.use(passport.initialize());
        app.use(passport.session());

        // Configure user serialization
        this.configureSerialization();

        // Configure Google Strategy
        this.configureGoogleStrategy();
    }

    private static configureSerialization(): void {
        passport.serializeUser((user, done) => {
            done(null, user);
        });

        passport.deserializeUser((user: Express.User, done) => {
            done(null, user);
        });
    }

    private static configureGoogleStrategy(): void {
        passport.use(
            new GoogleStrategy(
                {
                    clientID: Environment.googleAuth.clientId,
                    clientSecret: Environment.googleAuth.clientSecret,
                    callbackURL: '/api/auth/google/callback',
                    scope: ['profile', 'email'],
                },
                async (accessToken: string, refreshToken: string, profile: any, done: any) => {
                    try {
                        const user = await userService.getOrCreateUser(
                            profile.id,
                            profile.displayName,
                            profile.emails[0].value,
                            profile.photos[0].value
                        );
                        return done(null, user);
                    } catch (error) {
                        return done(error, null);
                    }
                }
            )
        );
    }
}
