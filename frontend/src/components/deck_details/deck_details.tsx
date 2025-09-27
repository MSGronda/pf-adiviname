import type { DeckDTO } from "../../services/dtos/deck_dtos";
import { Modal } from "@mantine/core";
import styles from './deck_details.module.css';

interface DeckDetailsModalProps {
    deck: DeckDTO;
    opened: boolean;
    onClose: () => void;
    // onSelect: (deck: Deck) => void;
}

export const DeckDetailsModal: React.FC<DeckDetailsModalProps> = ({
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