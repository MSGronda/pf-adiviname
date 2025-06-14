// = = = = =  User que usa Express y Passport  = = = = =
export interface UserProfile {
    googleId: string;
    username: string;
    email: string;
    photourl: string;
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
