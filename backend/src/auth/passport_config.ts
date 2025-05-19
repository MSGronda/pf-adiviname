import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { UserProfile } from "../models/users";
import Environment from "../environment/environment";
import {Express} from "express";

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
        passport.use(new GoogleStrategy({
            clientID: Environment.googleClientId,
            clientSecret: Environment.googleClientSecret,
            callbackURL: '/api/auth/google/callback',
            scope: ['profile', 'email']
        },
        async (accessToken: string, refreshToken: string, profile: any, done: any) => {
            try {
                // TODO: Implement database user creation
                // For now, we'll just create a user profile
                const user: UserProfile = {
                    googleId: profile.id,
                    displayName: profile.displayName,
                    email: profile.emails[0].value,
                    photo: profile.photos[0].value
                };

                return done(null, user);
            } catch (error) {
                return done(error, null);
            }
        }));
    }
} 