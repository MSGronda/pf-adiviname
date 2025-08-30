import { Card, Pill, Text, Tooltip } from '@mantine/core';
import styles from './user_lobby_item.module.css';
import { useEffect, useState } from 'react';

export interface LobbyUser {
    nickname: string;
    isAdmin: boolean;
    isPlayer: boolean;
    socketId: string;
}

const UserLobbyItem: React.FC<LobbyUser> = ({ nickname, isAdmin, isPlayer, socketId }) => {
    const [animation, setAnimation] = useState<string>(styles.zoomIn);

    useEffect(() => {
        // Reset animation when component mounts
        setAnimation(styles.zoomIn);

        return () => {
            // Set zoom out animation when component unmounts
            setAnimation(styles.zoomOut);
        };
    }, []);

    return (
        <Card className={`${styles.item} ${animation}`} radius="lg" withBorder id={socketId}>
            <div className={styles.name}>
                <Tooltip label={nickname} position="top" withArrow>
                    <Text fw={700} size="sm" className={styles.nickname}>
                        {nickname}
                    </Text>
                </Tooltip>
                {isPlayer && (
                    <Text fw={700} size="sm">
                        (tú)
                    </Text>
                )}
            </div>
            {isAdmin && (
                <Pill bg="#DC4925" c="white" fw={500}>
                    Admin
                </Pill>
            )}
        </Card>
    );
};

export default UserLobbyItem;
