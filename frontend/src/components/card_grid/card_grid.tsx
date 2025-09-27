import { SimpleGrid } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import type { CardData } from '../game_card/game_card';
import { GameCard } from '../game_card/game_card';
import styles from './card_grid.module.css';

interface CardGridProps {
    cards: CardData[];
    selectedCardIds: Set<string>;
    onCardClick: (id: string) => void;
    disabled?: boolean;
}

const CardGrid: React.FC<CardGridProps> = ({
    cards,
    selectedCardIds,
    onCardClick,
    disabled = false,
}) => {
    const isSmall = useMediaQuery('(max-width: 360px)');
    const isMobile = useMediaQuery('(max-width: 768px)');
    const cols = isSmall ? 3 : isMobile ? 4 : 4;

    return (
        <div className={styles.cardContainer}>
            <SimpleGrid cols={cols} spacing={isMobile ? 2 : 'xs'} verticalSpacing={isMobile ? 2 : 'xs'}>
                {cards.map(card => (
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
        </div>
    );
};

export default CardGrid;
