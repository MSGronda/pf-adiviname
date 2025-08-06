import { Card, Text } from '@mantine/core';
import styles from './game_card.module.css';
import type { GameCardProps } from '../../types/game';

export type CardData = GameCardProps;

interface CardProps extends CardData {
    isSelected: boolean;
    onClick?: () => void;
}

export const GameCard: React.FC<CardProps> = ({
    id,
    text,
    voteCount,
    voters,
    isDiscarded,
    isSelected,
    onClick,
}) => {
    // console.log(`GameCard: ${id} (${text}) - voteCount: ${voteCount}, isDiscarded: ${isDiscarded}, isSelected: ${isSelected}`);
    
    const isDisabled = isDiscarded || !onClick;
    
    return (
        <Card
            onClick={!isDiscarded ? onClick : undefined}
            className={`${styles.card} ${isDiscarded ? styles.discarded : isDisabled ? styles.disabled : styles.hoverable} ${isSelected ? styles.selected : ''}`}
            padding="lg"
            radius="lg"
            id={id}
        >
            <div className={styles.interior}>
            {!isDiscarded && voteCount > 0 &&
                <div className={styles.voteCount}>
                    {voteCount}
                </div>
            }
            <Text className={styles.text}>{text}</Text>
            </div>
        </Card>
    );
};
