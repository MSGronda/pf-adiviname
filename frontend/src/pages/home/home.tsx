import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserService, type UserProfile } from "../../services/user_service";
import styles from "./home.module.css";

const Home: React.FC = () => {
    const navigate = useNavigate();
    const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

    useEffect(() => {
        // Set page title
        document.title = "Adiviname";
        
        // Check if user is authenticated
        if (!UserService.isAuthenticated()) {
            navigate("/login");
            return;
        }

        // Get user profile from token
        const profile = UserService.getUserProfile();
        setUserProfile(profile);
    }, [navigate]);

    const handleCreateRoom = () => {
        navigate("/create-room");
    };

    const handleJoinRoom = () => {
        navigate("/join");
    };

    const handleUserProfile = () => {
        navigate("/user");
    };

    const handleLogout = async () => {
        try {
            await UserService.logout();
            navigate("/");
        } catch (error) {
            console.error("Logout failed:", error);
            navigate("/");
        }
    };

    if (!userProfile) {
        return (
            <div className={styles.container}>
                <div className={styles.loadingCard}>
                    <p>Cargando...</p>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            {/* Top Navigation */}
            <div className={styles.topNav}>
                <div className={styles.spacer}></div>
                <h1 className={styles.title}>Centro de Juegos</h1>
                <div className={styles.userSection}>
                    <img 
                        src={userProfile.photourl} 
                        alt="Avatar" 
                        className={styles.userAvatar}
                    />
                    <button 
                        className={styles.profileButton}
                        onClick={handleUserProfile}
                    >
                        Mi Perfil
                    </button>
                </div>
            </div>

            {/* Main Content */}
            <div className={styles.mainContent}>



                <div className={styles.actionSection}>
                    <button 
                        className={styles.primaryButton}
                        onClick={handleCreateRoom}
                    >
                        Crear Nueva Sala
                    </button>

                    <div className={styles.orDivider}>
                        <span>o</span>
                    </div>

                    <button 
                        className={styles.secondaryButton}
                        onClick={handleJoinRoom}
                    >
                        Unirse a una Sala
                    </button>
                </div>

                <div className={styles.infoSection}>
                    <div className={styles.infoCard}>
                        <h3>💡 Tip del día</h3>
                        <p>Crea tu propia sala para jugar con amigos o únete a una existente para conocer nuevos jugadores.</p>
                    </div>


                </div>
            </div>
        </div>
    );
};

export default Home; 