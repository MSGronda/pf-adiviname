import type { DeckDTO } from "../../services/dtos/deck_dtos";
import styles from "./change_deck.module.css"
import { useState } from "react";
import { Modal, Button, Group } from "@mantine/core";


interface ChangeDeckModalProps {
    decks: DeckDTO[];
    opened: boolean;
    onClose: () => void;
    onDeckSelected: (deck: DeckDTO) => void;
}

const ChangeDeckModal: React.FC<ChangeDeckModalProps> = ({
    decks,
    opened,
    onClose,
    onDeckSelected,
}) => {
    const [selectedDeck, setSelectedDeck] = useState<DeckDTO | null>(null);

    const handleSelect = () => {
        if (selectedDeck) {
            onDeckSelected(selectedDeck);
            onClose();
        }
    };

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title="Selecciona un mazo"
            size="xl"
            centered
            zIndex={10010}
            classNames={{
                inner: styles.deckModalInner,
                content: styles.deckModalContent,
                body: styles.deckModalBody,
            }}
        >
            <div className={styles.deckOptions}>
                {decks.map((deck) => (
                    <div
                        key={deck.id}
                        className={`${styles.deckOption} ${selectedDeck?.id === deck.id ? styles.selected : ""}`}
                        onClick={() => setSelectedDeck(deck)}
                    >
                        <h4>{deck.title}</h4>
                        <p>{deck.theme}</p>
                    </div>
                ))}
            </div>
            <Group mt="md">
                <Button variant="default" onClick={onClose}>Cancelar</Button>
                <Button disabled={!selectedDeck} onClick={handleSelect}>
                    Cambiar mazo
                </Button>
            </Group>
        </Modal>
    );
};

export default ChangeDeckModal;