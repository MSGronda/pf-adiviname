import React from "react";
import { useNavigate } from "react-router-dom";
import styles from "./landing.module.css";

const Landing: React.FC = () => {
    const navigate = useNavigate();

    const handleJoinRoom = () => {
        navigate("/join");
    };

    const handleLoginSignup = () => {
        navigate("/login");
    };

    return (
        <div className={styles.container}>
            <h1 className={styles.title}>¡Adiviname!</h1>
            
            <div className={styles.description}>
                <p>
                    ¡El juego de deducción social <b>más divertido</b>! Colaborá con tus amigos para descubrir 
                    la carta secreta usando pistas misteriosas. En 5 rondas emocionantes, tendrán que 
                    discutir, deducir y descartar cartas hasta encontrar la respuesta correcta. 
                    ¿Podrán resolver el misterio juntos?
                </p>
            </div>
            
            <div className={styles.buttonContainer}>
                <button 
                    className={styles.primaryButton}
                    onClick={handleJoinRoom}
                >
                    Unirse a una sala
                </button>
                
                <button 
                    className={styles.secondaryButton}
                    onClick={handleLoginSignup}
                >
                    Iniciar sesión / Registrarse
                </button>
            </div>
        </div>
    );
};

export default Landing; 