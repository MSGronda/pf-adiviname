import { Title } from '@mantine/core';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GameRoomService } from '../../services/game_room_service';
import { parseBackendError } from '../../utils/apiErrorHandling';
import styles from './join_room.module.css';
import { decodeJoinToken } from '../../utils/jwt';

const JoinRoom: React.FC = () => {
    const navigate = useNavigate();
    const [gameCode, setGameCode] = useState('');
    const [error, setError] = useState('');
    const [nickname, setNickname] = useState('');
    const [roomValidated, setRoomValidated] = useState(false);
    const [isAnimating, setIsAnimating] = useState(false);

    useEffect(() => {
        // Set page title
        document.title = "Unirse a sala - Adiviname";
    }, []);

    const handleValidationSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!/^[a-zA-Z0-9]{6}$/.test(gameCode)) {
            setError('El código tiene que ser de 6 letras o números');
            return;
        }

        try {

            const response = await GameRoomService.getRoom(gameCode);

            setIsAnimating(true);
            // Wait for animation to complete before showing nickname form
            setTimeout(() => {
                setRoomValidated(true);
                setIsAnimating(false);
            }, 300);
        } catch (error: any) {
            const status = error.response?.status;
            if (status === 404) {
                setError('La sala no existe');
            } else if (status === 409) {
                setError('La sala existe pero no te podés unir en este momento');
            } else {
                setError('Error al validar la sala');
            }
        }
    };

    const handleNicknameSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (nickname.trim().length === 0) {
            setError('El apodo no puede estar vacío');
            return;
        }

        try {
            const response = await GameRoomService.joinRoom(gameCode, nickname)
            console.log(response)
            // Se guarda en session storage el token para conectarse a ws
            sessionStorage.setItem('JoinToken', response.token)
            const decoded = decodeJoinToken(response.token);
            if (decoded) {
                sessionStorage.setItem('SessionId', decoded.sessionId);
            }

            navigate(`/game/${gameCode}`)
        } catch (error: any) {
            const { error_message, error_description, status } = parseBackendError(error);
            console.log(error)
            switch (error_message) {
                case 'nickname conflict':
                    setError('Ese apodo ya está en uso en esta sala');
                    break;
                case 'game room conflict':
                    setError('La sala ya no está disponible para unirse');
                    break;
                default:
                    setError(error_description || 'Error desconocido');
            }
        }
    }

    const handleBack = () => {
        if (roomValidated) {
            setRoomValidated(false);
            setError('');
        } else {
            navigate(-1);
        }
    };

    return (
        <div className={styles.container}>
            <Title className={styles.title}>Adiviname!</Title>
            <form
                onSubmit={handleValidationSubmit}
                className={`${styles.form} ${roomValidated ? styles.hiddenOut : styles.visible}`}
                style={{ display: roomValidated ? 'none' : 'flex' }}
            >
                <button
                    type="button"
                    className={styles.backButton}
                    onClick={handleBack}
                >
                    ← Volver
                </button>

                <input
                    type="text"
                    value={gameCode}
                    onChange={(e) => {
                        setGameCode(e.target.value.toUpperCase());
                        setError('');
                    }}
                    placeholder="Código de la sala"
                    className={styles.input}
                    maxLength={6}
                />
                {error && <p className={styles.error}>{error}</p>}
                <button type="submit" className={styles.submitButton}>
                    Entrar
                </button>
            </form>
            <form
                onSubmit={handleNicknameSubmit}
                className={`${styles.form} ${roomValidated ? styles.visible : styles.hiddenIn}`}
                style={{ display: !roomValidated ? 'none' : 'flex' }}
            >
                <button
                    type="button"
                    className={styles.backButton}
                    onClick={handleBack}
                >
                    ← Volver
                </button>

                <input
                    type="text"
                    value={nickname}
                    onChange={(e) => {
                        setNickname(e.target.value);
                        setError('');
                    }}
                    placeholder="Tu apodo"
                    className={styles.input}
                    maxLength={20}
                />
                {error && <p className={styles.error}>{error}</p>}
                <button type="submit" className={styles.submitButton}>
                    Unirse
                </button>
            </form>
        </div>
    );
};

export default JoinRoom;
