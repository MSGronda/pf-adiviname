import React from "react";
import type { DeckDTO } from "../../services/dtos/deck_dtos";
import styles from "./deck_details_modal.module.css";

interface DeckDetailsModalProps {
    deck: DeckDTO;
    isOpen: boolean;
    onClose: () => void;
    onSelect: () => void;
}

const DeckDetailsModal: React.FC<DeckDetailsModalProps> = ({ deck, isOpen, onClose, onSelect }) => {
    if (!isOpen) return null;

    return (
        <div className={styles.modalOverlay} onClick={onClose}>
            <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                <div className={styles.modalHeader}>
                    <h2 className={styles.deckTitle}>{deck.title}</h2>
                    <button className={styles.closeButton} onClick={onClose}>
                        ×
                    </button>
                </div>

                <div className={styles.modalBody}>
                    <div className={styles.deckInfo}>
                        <p className={styles.theme}>
                            <strong>Tema:</strong> {deck.theme}
                        </p>
                    </div>

                    <div className={styles.cardsSection}>
                        <h3 className={styles.sectionTitle}>Cartas</h3>
                        <div className={styles.cardsGrid}>
                            {deck.cards.map((card, index) => (
                                <div key={index} className={styles.card}>
                                    <div className={styles.cardContent}>
                                        {card}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className={styles.hintsSection}>
                        <h3 className={styles.sectionTitle}>Pistas</h3>
                        <div className={styles.hintsGrid}>
                            {deck.hints.map((hint, index) => (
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
                </div>

                <div className={styles.modalFooter}>
                    <button className={styles.cancelButton} onClick={onClose}>
                        Cancelar
                    </button>
                    <button className={styles.selectButton} onClick={onSelect}>
                        Seleccionar este mazo
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DeckDetailsModal; 