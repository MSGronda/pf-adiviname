import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserService, type UserProfile } from "../../services/user_service";
import styles from "./user.module.css";

const User: React.FC = () => {
    const navigate = useNavigate();
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Set page title
        document.title = "Mi perfil - Adiviname";
        
        // Check if user is authenticated
        if (!UserService.isAuthenticated()) {
            navigate("/login");
            return;
        }

        // Get user profile from token
        const profile = UserService.getUserProfile();
        setUserProfile(profile);
        setLoading(false);
    }, [navigate]);

    const handleLogout = async () => {
        try {
            await UserService.logout();
            navigate("/");
        } catch (error) {
            console.error("Logout failed:", error);
            // Still navigate to home even if logout fails
            navigate("/");
        }
    };

    const handleBack = () => {
        navigate(-1);
    };

    if (loading) {
        return (
            <div className={styles.container}>
                <div className={styles.form}>
                    <p>Cargando...</p>
                </div>
            </div>
        );
    }

    if (!userProfile) {
        return (
            <div className={styles.container}>
                <div className={styles.form}>
                    <p>Error cargando información del usuario</p>
                    <button className={styles.button} onClick={() => navigate("/login")}>
                        Volver a iniciar sesión
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <h1 className={styles.title}>Mi Perfil</h1>
            
            <div className={styles.form}>
                <button 
                    className={styles.backButton}
                    onClick={handleBack}
                >
                    ← Volver
                </button>
                
                <div className={styles.profileSection}>
                    <div className={styles.avatarContainer}>
                        <img 
                            src={userProfile.photourl} 
                            alt="Avatar" 
                            className={styles.avatar}
                        />
                    </div>
                    
                    <div className={styles.userInfo}>
                        <div className={styles.infoItem}>
                            <label className={styles.label}>Nombre:</label>
                            <span className={styles.value}>{userProfile.username}</span>
                        </div>
                        
                        <div className={styles.infoItem}>
                            <label className={styles.label}>Email:</label>
                            <span className={styles.value}>{userProfile.email}</span>
                        </div>
                    </div>
                </div>
                
                <div className={styles.actionButtons}>
                    <button 
                        className={styles.logoutButton}
                        onClick={handleLogout}
                    >
                        Cerrar Sesión
                    </button>
                </div>
            </div>
        </div>
    );
};

export default User; 