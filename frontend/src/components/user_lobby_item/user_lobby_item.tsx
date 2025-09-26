import { Card, Pill, Text, Tooltip, ActionIcon, Modal, Button } from '@mantine/core';
import { IconX } from '@tabler/icons-react';
import styles from './user_lobby_item.module.css';
import { useEffect, useState } from 'react';

export interface LobbyUser {
    nickname: string;
    isAdmin: boolean;
    isPlayer: boolean;
    socketId: string;
}

interface UserLobbyItemProps extends LobbyUser {
    isCurrentUserAdmin?: boolean;
    onKickPlayer?: (socketId: string) => void;
}

const UserLobbyItem: React.FC<UserLobbyItemProps> = ({ nickname, isAdmin, isPlayer, socketId, isCurrentUserAdmin, onKickPlayer }) => {
    const [animation, setAnimation] = useState<string>(styles.zoomIn);
    const [showKickModal, setShowKickModal] = useState(false);

    useEffect(() => {
        // Reset animation when component mounts
        setAnimation(styles.zoomIn);

        return () => {
            // Set zoom out animation when component unmounts
            setAnimation(styles.zoomOut);
        };
    }, []);

    const handleKick = () => {
        setShowKickModal(false);
        if (onKickPlayer) {
            onKickPlayer(socketId);
        }
    };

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
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {isAdmin && (
                    <Pill bg="#DC4925" c="white" fw={500}>
                        Admin
                    </Pill>
                )}
                {/* Show kick button only if current user is admin, this is not himself, and not another admin */}
                {isCurrentUserAdmin && !isPlayer && !isAdmin && onKickPlayer && (
                    <>
                        <ActionIcon
                            color="red"
                            variant="subtle"
                            onClick={() => setShowKickModal(true)}
                            aria-label="Expulsar jugador"
                        >
                            <IconX size={18} />
                        </ActionIcon>
                        <Modal
                            opened={showKickModal}
                            onClose={() => setShowKickModal(false)}
                            title="Expulsar jugador"
                            centered
                            size="sm"
                            zIndex={10010}
                            portalProps={{ target: document.body }}
                            classNames={{
                                inner: styles.kickModalInner,
                                content: styles.kickModal,
                                body: styles.kickModalBody,
                            }}
                        >
                            <Text>
                                ¿Seguro que quieres expulsar a <b>{nickname}</b> de la sala?
                            </Text>
                            <div className={styles.kickModalButtons}>
                                <Button color="gray" variant="outline" onClick={() => setShowKickModal(false)}>
                                    Cancelar
                                </Button>
                                <Button color="red" variant="filled" onClick={handleKick}>
                                    Expulsar
                                </Button>
                            </div>
                        </Modal>

                    </>
                )}
            </div>
        </Card>
    );
};

export default UserLobbyItem;
