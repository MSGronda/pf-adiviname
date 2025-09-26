import type { DeckDTO } from "../../services/dtos/deck_dtos";
import styles from './deck_card.module.css';
import { Modal, Button } from "@mantine/core";
import { useState } from "react";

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

interface DeckDetailsModalProps {
    deck: DeckDTO;
    opened: boolean;
    onClose: () => void;
    // onSelect: (deck: Deck) => void;
}

const DeckDetailsModal: React.FC<DeckDetailsModalProps> = ({
    deck,
    opened,
    onClose,
    // onSelect,
}) => {
    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title={deck.title}
            centered
            size="lg"
            zIndex={10010}
            portalProps={{ target: document.body }}
            classNames={{
                inner: styles.deckModalInner,
                content: styles.deckModalContent,
                body: styles.deckModalBody,
            }}
        >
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
                            <div className={styles.cardContent}>{card}</div>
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

            {/* <div className={styles.modalFooter}>
                <Button variant="default" onClick={onClose} mr="sm">
                    Cancelar
                </Button>
                <Button onClick={() => onSelect(deck)}>Seleccionar este mazo</Button>
            </div> */}
        </Modal>
    );
};

export const DeckCard: React.FC<DeckDTO> = ({ id, title, theme, cards, hints }) => {
    const [modalOpened, setModalOpened] = useState(false);

    console.log(cards, hints);
    return (
        <>
            <div
                key={id}
                className={styles.deckOption}
                onClick={() => setModalOpened(true)}
            // className={`${styles.deckOption} ${selectedDeck?.id === deck.id ? styles.selected : ''}`}
            // onClick={() => handleDeckClick(deck)}
            >
                <div className={styles.deckHeader}>
                    <h4 className={styles.deckName}>{title}</h4>
                </div>
                <p className={styles.deckTheme}>{theme}</p>
                <div className={styles.infoIcon}>
                    <InfoIcon size={16} />
                </div>
                {/* {selectedDeck?.id === deck.id && (
                <div className={styles.selectedIndicator}>
                    ✓ Seleccionado
                </div>
            )} */}
            </div>

            <DeckDetailsModal
                deck={{ id, title, theme, cards, hints }}
                opened={modalOpened}
                onClose={() => setModalOpened(false)}
            // onSelect={handleSelectDeck}
            />

        </>
    )
}