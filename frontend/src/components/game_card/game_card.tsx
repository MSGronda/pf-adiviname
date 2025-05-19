import { Card, Text } from '@mantine/core';
import styles from './game_card.module.css';

type Player = { id: string; name: string };

export type CardData = {
    id: string;
    text: string;
    voteCount: number;
    voters: Player[] | null;
    isDiscarded: boolean;
}

interface CardProps extends CardData {
    isSelected: boolean;
    onClick?: () => void;
}

const GameCard: React.FC<CardProps> = ({
    id,
    text,
    voteCount,
    voters,
    isDiscarded,
    isSelected,
    onClick,
}) => {
    return (
        <Card
            onClick={!isDiscarded ? onClick : undefined}
            className={`${styles.card} ${isDiscarded ? styles.discarded : styles.hoverable} ${isSelected ? styles.selected : ''}`}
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

export default GameCard;