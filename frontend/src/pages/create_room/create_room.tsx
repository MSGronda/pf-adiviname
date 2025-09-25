import { Center, Group, Title, Button } from '@mantine/core';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DeckService } from '../../services/deck_service';
import type { DeckDTO } from '../../services/dtos/deck_dtos';
import { GameRoomService } from '../../services/game_room_service';
import { UserService } from '../../services/user_service';
import { parseBackendError } from '../../utils/apiErrorHandling';
import styles from './create_room.module.css';
import DeckDetailsModal from './deck_details_modal';
import DeckCreationModal from './deck_creation_modal';
import { decodeJoinToken } from '../../utils/jwt';

// Simple Info Icon component
const InfoIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
    <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
    >
        <circle cx="12" cy="12" r="10"></circle>
        <path d="M12 16v-4"></path>
        <path d="M12 8h.01"></path>
    </svg>
);

const CreateRoom: React.FC = () => {
    const navigate = useNavigate();
    const [decks, setDecks] = useState<DeckDTO[]>([]);
    const [selectedDeck, setSelectedDeck] = useState<DeckDTO | null>(null);
    const [modalDeck, setModalDeck] = useState<DeckDTO | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDeckCreationModalOpen, setIsDeckCreationModalOpen] = useState(false);
    const [error, setError] = useState('');
    const [isCreating, setIsCreating] = useState(false);
    const [isLoadingDecks, setIsLoadingDecks] = useState(true);

    useEffect(() => {
        // Set page title
        document.title = 'Crear sala - Adiviname';

        // Check if user is authenticated
        if (!UserService.isAuthenticated()) {
            navigate('/login');
            return;
        }

        // Check for existing temporary deck in session storage
        const tempDeckJson = sessionStorage.getItem('tempDeck');
        if (tempDeckJson) {
            try {
                const tempDeck = JSON.parse(tempDeckJson);
                setSelectedDeck(tempDeck);
            } catch (error) {
                // Invalid JSON, clear it
                sessionStorage.removeItem('tempDeck');
            }
        }

        // Load decks from API
        loadDecks();
    }, [navigate]);

    const loadDecks = async () => {
        try {
            setIsLoadingDecks(true);
            const response = await DeckService.getAllDecks();

            // Merge temporary deck from session storage (if any)
            let mergedDecks: DeckDTO[] = response.decks ?? [];

            const tempDeckJson = sessionStorage.getItem('tempDeck');
            if (tempDeckJson) {
                try {
                    const tempDeck: DeckDTO = JSON.parse(tempDeckJson);
                    const exists = mergedDecks.some(d => d.id === tempDeck.id);
                    if (!exists) {
                        mergedDecks = [tempDeck, ...mergedDecks];
                    }
                } catch {
                    // ignore invalid temp deck json
                }
            }

            setDecks(mergedDecks);
        } catch (error: any) {
            const { error_description } = parseBackendError(error);
            setError(error_description || 'Error al cargar los mazos');
        } finally {
            setIsLoadingDecks(false);
        }
    };

    const handleCreateRoom = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!selectedDeck) {
            setError('Selecciona un mazo de cartas');
            return;
        }

        setIsCreating(true);
        setError('');

        try {
            let response;
            
            // Check if this is a temporary deck (created via deck creation modal)
            if (selectedDeck.id > 100000000) { // Temporary decks have large IDs
                // Create room with temporary deck
                response = await GameRoomService.createRoomWithTempDeck(selectedDeck);
            } else {
                // Create room with existing deck
                response = await GameRoomService.createRoom(selectedDeck.id);
            }

            // Store the token in session storage for WebSocket connection
            sessionStorage.setItem('JoinToken', response.token);
            const decoded = decodeJoinToken(response.token);
            if (decoded) {
                sessionStorage.setItem('SessionId', decoded.sessionId);
            }

            // Clear temporary deck from session storage since room is created
            sessionStorage.removeItem('tempDeck');

            // Navigate to the game room
            navigate(`/game/${response.code}`);
        } catch (error: any) {
            const { error_message: code, error_description } = parseBackendError(error);

            switch (code) {
                case 'unauthorized':
                    setError('No tienes permisos para crear una sala');
                    break;
                case 'invalid_deck':
                    setError('El mazo seleccionado no es válido');
                    break;
                default:
                    setError(error_description || 'Error al crear la sala');
            }
        } finally {
            setIsCreating(false);
        }
    };

    const handleDeckClick = (deck: DeckDTO) => {
        setModalDeck(deck);
        setIsModalOpen(true);
    };

    const handleModalSelect = () => {
        if (modalDeck) {
            setSelectedDeck(modalDeck);
            setError('');
        }
        setIsModalOpen(false);
        setModalDeck(null);
    };

    const handleModalClose = () => {
        setIsModalOpen(false);
        setModalDeck(null);
    };

    const handleBack = () => {
        navigate('/home');
    };

    // opens modal to create a new deck. First queries for theme to pass on to gemini service and then shows the generated deck giving the option to save or reroll deck
    const handleCreateDeck = () => {
        // Check if user is authenticated before opening modal
        if (!UserService.isAuthenticated()) {
            setError('Debes estar autenticado para crear un mazo. Por favor, inicia sesión nuevamente.');
            return;
        }
        setIsDeckCreationModalOpen(true);
    };

    const handleDeckCreated = (deck: DeckDTO) => {
        // Store the temporary deck and select it
        setSelectedDeck(deck);
        // Ensure the newly created deck appears in the list immediately
        setDecks(prev => {
            const exists = prev.some(d => d.id === deck.id);
            if (exists) {
                return prev.map(d => (d.id === deck.id ? deck : d));
            }
            return [deck, ...prev];
        });
        setError('');
        setIsDeckCreationModalOpen(false);
    };
    

    const handleDeckCreationModalClose = () => {
        setIsDeckCreationModalOpen(false);
    };


    return (
        <div className={styles.container}>
            <Title className={styles.title}>Crear Nueva Sala</Title>

            <form onSubmit={handleCreateRoom} className={styles.form}>
                <button type="button" className={styles.backButton} onClick={handleBack}>
                    ← Volver al inicio
                </button>

                <div className={styles.deckSection}>
                    <Group justify="space-between" align="center">
                        <Center></Center>
                        <h3 className={styles.sectionTitle}>Selecciona un mazo de cartas o crea uno</h3>
                        <Center>
                            <Button variant="transparent" color="red" size="lg" onClick={handleCreateDeck}>+</Button>
                        </Center>
                    </Group>
                    {isLoadingDecks ? (
                        <div className={styles.loadingContainer}>
                            <div className={styles.spinner}></div>
                            <p>Cargando mazos...</p>
                        </div>
                    ) : decks.length === 0 ? (
                        <div className={styles.noDecks}>
                            <p>No hay mazos disponibles en este momento.</p>
                        </div>
                    ) : (
                        <div className={styles.deckOptions}>
                            {decks.map(deck => (
                                <div
                                    key={deck.id}
                                    className={`${styles.deckOption} ${selectedDeck?.id === deck.id ? styles.selected : ''}`}
                                    onClick={() => handleDeckClick(deck)}
                                >
                                    <div className={styles.deckHeader}>
                                        <h4 className={styles.deckName}>{deck.title}</h4>
                                    </div>
                                    <p className={styles.deckTheme}>{deck.theme}</p>
                                    <div className={styles.infoIcon}>
                                        <InfoIcon size={16} />
                                    </div>
                                    {selectedDeck?.id === deck.id && (
                                        <div className={styles.selectedIndicator}>
                                            ✓ Seleccionado
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {error && <p className={styles.error}>{error}</p>}

                <button
                    type="submit"
                    className={styles.createButton}
                    disabled={isCreating || !selectedDeck || isLoadingDecks}
                >
                    {isCreating ? 'Creando sala...' : 'Crear sala'}
                </button>
            </form>

            {modalDeck && (
                <DeckDetailsModal
                    deck={modalDeck}
                    isOpen={isModalOpen}
                    onClose={handleModalClose}
                    onSelect={handleModalSelect}
                />
            )}

            <DeckCreationModal
                isOpen={isDeckCreationModalOpen}
                onClose={handleDeckCreationModalClose}
                onDeckCreated={handleDeckCreated}
            />
        </div>
    );
};

export default CreateRoom;
