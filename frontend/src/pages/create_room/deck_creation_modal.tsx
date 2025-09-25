import React, { useState, useEffect, useRef } from 'react';
import type { DeckDTO } from '../../services/dtos/deck_dtos';
import { DeckService } from '../../services/deck_service';
import { UserService } from '../../services/user_service';
import { parseBackendError } from '../../utils/apiErrorHandling';
import styles from './deck_creation_modal.module.css';

interface DeckCreationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onDeckCreated: (deck: DeckDTO) => void;
}

type ModalStep = 'theme-input' | 'generating' | 'preview';

const DeckCreationModal: React.FC<DeckCreationModalProps> = ({ isOpen, onClose, onDeckCreated }) => {
    const [currentStep, setCurrentStep] = useState<ModalStep>('theme-input');
    const [theme, setTheme] = useState('');
    const [generatedDeck, setGeneratedDeck] = useState<DeckDTO | null>(null);
    const [error, setError] = useState('');
    const inputRef = useRef<HTMLInputElement>(null);

    // Auto-focus input when modal opens and is in theme-input step
    useEffect(() => {
        if (isOpen && currentStep === 'theme-input' && inputRef.current) {
            inputRef.current.focus();
        }
    }, [isOpen, currentStep]);

    if (!isOpen) {
        return null;
    }


    const handleThemeSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!theme.trim()) {
            setError('Por favor ingresa un tema para el mazo');
            return;
        }

        

        // Check if user is authenticated before proceeding
        if (!UserService.isAuthenticated()) {
            setError('Debes estar autenticado para crear un mazo. Por favor, inicia sesión nuevamente.');
            setCurrentStep('theme-input');
            return;
        }

        setError('');
        setCurrentStep('generating');

        try {
            const response = await DeckService.generateDeck(theme.trim());
            setGeneratedDeck(response.deck);
            setCurrentStep('preview');
        } catch (error: any) {
            const { error_message: code, error_description } = parseBackendError(error);
            
            if (code === 'unauthorized' || error.response?.status === 401) {
                setError('Tu sesión ha expirado. Por favor, inicia sesión nuevamente.');
            } else if (error_description?.includes('No se pudo generar un mazo con ese tema')) {
                setError(error_description);
            } else {
                setError(error_description || 'Error al generar el mazo');
            }
            setCurrentStep('theme-input');
        }
    };

    const handleAcceptDeck = async () => {
        if (!generatedDeck) return;

        try {
            // Store temporary deck in session storage for persistence
            sessionStorage.setItem('tempDeck', JSON.stringify(generatedDeck));
            
            // Pass the temporary deck to the parent component
            // The parent will handle creating the room with this deck
            onDeckCreated(generatedDeck);
            handleClose();
        } catch (error: any) {
            const { error_description } = parseBackendError(error);
            setError(error_description || 'Error al procesar el mazo');
        }
    };

    const handleReroll = () => {
        setGeneratedDeck(null);
        setError('');
        setCurrentStep('theme-input');
        // Clear any existing temp deck from session storage
        sessionStorage.removeItem('tempDeck');
    };

    const handleClose = () => {
        setCurrentStep('theme-input');
        setTheme('');
        setGeneratedDeck(null);
        setError('');
        // Clear any existing temp deck from session storage
        sessionStorage.removeItem('tempDeck');
        onClose();
    };

    const renderThemeInput = () => (
        <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
                <h2 className={styles.modalTitle}>Crear Nuevo Mazo</h2>
                <button className={styles.closeButton} onClick={handleClose}>
                    ×
                </button>
            </div>

            <div className={styles.modalBody}>
                <p className={styles.instruction}>
                    Ingresa el tema para tu nuevo mazo de cartas. Por ejemplo: "Batman", "Disney movies", "Fútbol", etc.
                </p>
                
                <form onSubmit={handleThemeSubmit} className={styles.themeForm}>
                    <input
                        ref={inputRef}
                        type="text"
                        value={theme}
                        onChange={(e) => setTheme(e.target.value)}
                        placeholder="Ej: Batman, Disney movies, Fútbol..."
                        className={styles.themeInput}
                        maxLength={50}
                    />
                    {error && <p className={styles.error}>{error}</p>}
                    <button type="submit" className={styles.generateButton} disabled={!theme.trim()}>
                        Generar Mazo
                    </button>
                </form>
            </div>
        </div>
    );

    const renderGenerating = () => (
        <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
                <h2 className={styles.modalTitle}>Generando Mazo</h2>
            </div>

            <div className={styles.modalBody}>
                <div className={styles.loadingContainer}>
                    <div className={styles.spinner}></div>
                    <p>Generando tu mazo personalizado...</p>
                    <p className={styles.loadingSubtext}>Esto puede tomar unos segundos</p>
                </div>
            </div>
        </div>
    );

    const renderPreview = () => (
        <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHeader}>
                <h2 className={styles.deckTitle}>{generatedDeck?.title}</h2>
                <button className={styles.closeButton} onClick={handleClose}>
                    ×
                </button>
            </div>

            <div className={styles.modalBody}>
                <div className={styles.deckInfo}>
                    <p className={styles.theme}>
                        <strong>Tema:</strong> {generatedDeck?.theme}
                    </p>
                </div>

                <div className={styles.cardsSection}>
                    <h3 className={styles.sectionTitle}>Cartas</h3>
                    <div className={styles.cardsGrid}>
                        {generatedDeck?.cards.map((card, index) => (
                            <div key={index} className={styles.card}>
                                <div className={styles.cardContent}>{card}</div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className={styles.hintsSection}>
                    <h3 className={styles.sectionTitle}>Pistas</h3>
                    <div className={styles.hintsGrid}>
                        {generatedDeck?.hints.map((hint, index) => (
                            <div key={index} className={styles.hintCard}>
                                <div className={styles.hintSideRed}>
                                    <div className={styles.hintText}>{hint.hint1}</div>
                                </div>
                                <div className={styles.hintSideGrey}>
                                    <div className={styles.hintText}>{hint.hint2}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {error && <p className={styles.error}>{error}</p>}
            </div>

            <div className={styles.modalFooter}>
                <button className={styles.rerollButton} onClick={handleReroll}>
                    Generar Otro
                </button>
                <button className={styles.acceptButton} onClick={handleAcceptDeck}>
                    Aceptar y Usar
                </button>
            </div>
        </div>
    );

    return (
        <div className={styles.modalOverlay} onClick={handleClose}>
            {currentStep === 'theme-input' && renderThemeInput()}
            {currentStep === 'generating' && renderGenerating()}
            {currentStep === 'preview' && renderPreview()}
        </div>
    );
};

export default DeckCreationModal;
