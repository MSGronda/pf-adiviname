// = = = = =  User que usa Express y Passport  = = = = =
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

// = = = = =  User de Postgres  = = = = =
export interface User extends UserProfile {
    id: number;

}
