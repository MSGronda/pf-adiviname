import { DeckDetailsModal } from "../deck_details/deck_details";
import type { DeckDTO } from "../../services/dtos/deck_dtos";
import styles from './deck_card.module.css';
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