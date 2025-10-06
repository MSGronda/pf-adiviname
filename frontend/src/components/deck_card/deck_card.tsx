import { useState } from "react";
import type { DeckDTO } from "../../services/dtos/deck_dtos";
import { DeckDetailsModal } from "../deck_details/deck_details";
import styles from './deck_card.module.css';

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
        role="img"
        aria-label="Información"
    >
        <title>Información</title>
        <circle cx="12" cy="12" r="10"></circle>
        <path d="M12 16v-4"></path>
        <path d="M12 8h.01"></path>
    </svg>
);


type DeckCardProps = DeckDTO & { compact?: boolean };

export const DeckCard: React.FC<DeckCardProps> = ({ id, title, theme, cards, hints, compact }) => {
    const [modalOpened, setModalOpened] = useState(false);

    console.log(cards, hints);
    return (
        <>
            <button
                key={id}
                type="button"
                className={styles.deckOption}
                onClick={() => setModalOpened(true)}
                style={compact ? ({
                    ['--deck-padding']: '0.75rem',
                    ['--deck-padding-top']: '1rem',
                    ['--deck-padding-bottom']: '1.25rem',
                    ['--deck-width']: '16rem',
                } as React.CSSProperties) : undefined}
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
            </button>

            <DeckDetailsModal
                deck={{ id, title, theme, cards, hints }}
                opened={modalOpened}
                onClose={() => setModalOpened(false)}
            // onSelect={handleSelectDeck}
            />

        </>
    )
}