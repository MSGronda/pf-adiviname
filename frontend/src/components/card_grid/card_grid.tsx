import { SimpleGrid } from "@mantine/core";
import { GameCard } from "../game_card/game_card";
import type { CardData } from "../game_card/game_card";


interface CardGridProps {
    cards: CardData[];
    selectedCardIds: Set<string>;
    onCardClick: (id: string) => void;
    disabled?: boolean;
}

const CardGrid: React.FC<CardGridProps> = ({ cards, selectedCardIds, onCardClick, disabled = false }) => {
    return (
        <SimpleGrid
            cols={4}
            spacing="xs"
        >
            {cards.map((card) => (
                <GameCard
                    key={card.id}
                    id={card.id}
                    text={card.text}
                    voteCount={card.voteCount}
                    voters={card.voters}
                    isDiscarded={card.isDiscarded}
                    isSelected={selectedCardIds.has(card.id)}
                    onClick={disabled ? undefined : () => onCardClick(card.id)}
                />
            ))}
        </SimpleGrid>
    )
}

export default CardGrid;