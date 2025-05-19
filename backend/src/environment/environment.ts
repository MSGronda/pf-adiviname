import {config} from "dotenv";

config();       // Cargamos el .env

const Environment = {
    port: process.env.PORT || 3000,
    clientUrl: process.env.CLIENT_URL,
    jwtSecret: process.env.JWT_SECRET || 'default_secret',
    https: process.env.NODE_ENV === 'production',
    googleClientId: process.env.GOOGLE_CLIENT_ID || '',
    googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
}

export default Environment;
