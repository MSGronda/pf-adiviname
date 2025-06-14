import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { UserService } from "../../services/user_service";
import styles from "./login.module.css";

const Login: React.FC = () => {
    const navigate = useNavigate();

    useEffect(() => {
        // Set page title
        document.title = "Iniciar sesión - Adiviname";
        
        // Check if user is already authenticated
        if (UserService.isAuthenticated()) {
            navigate("/home");
        }
    }, [navigate]);

    const handleGoogleLogin = () => {
        UserService.initiateGoogleLogin();
    };

    const handleGoogleSignup = () => {
        // Google OAuth handles both login and signup
        UserService.initiateGoogleLogin();
    };

    const handleBack = () => {
        navigate("/");
    };

    return (
        <div className={styles.container}>
            <h1 className={styles.title}>Bienvenido</h1>
            
            <div className={styles.form}>
                <button 
                    className={styles.backButton}
                    onClick={handleBack}
                >
                    ← Volver
                </button>
                
                <h2 className={styles.subtitle}>Comenzar</h2>
                
                <button 
                    className={styles.googleButton}
                    onClick={handleGoogleLogin}
                >
                    Iniciar sesión con Google
                </button>
                
                <div className={styles.divider}>
                    <span>o</span>
                </div>
                
                <button 
                    className={styles.googleButton}
                    onClick={handleGoogleSignup}
                >
                    Registrarse con Google
                </button>
                
                <p className={styles.info}>
                    Ambas opciones usan Google OAuth para autenticación segura
                </p>
            </div>
        </div>
    );
};

export default Login; 