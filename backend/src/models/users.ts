export interface UserProfile {
    googleId: string;
    displayName: string;
    email: string;
    photo: string;
}

declare global {
    namespace Express {
        interface User extends UserProfile {}
    }
}