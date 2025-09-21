import { ActionIcon, Button, Card, Modal, Tabs, Text, Tooltip } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { IconCopy, IconInfoCircle } from '@tabler/icons-react';
import { useState } from 'react';
import SimpleHeader from '../../simple_header/simple_header';
import LobbyUserList from '../../user_lobby_item/lobby_user_list';
import { type LobbyUser } from '../../user_lobby_item/user_lobby_item';
import Chat from '../chat/chat';
import styles from './lobby_screen.module.css';

interface LobbyProps {
    code: string;
    users: LobbyUser[];
    onStartGame: () => void;
}

const LobbyScreen: React.FC<LobbyProps> = ({ code, users, onStartGame }) => {
    const currentUser = users.find(user => user.isPlayer);
    const isAdmin = currentUser?.isAdmin;
    const [showCopiedTooltip, setShowCopiedTooltip] = useState(false);
    const [showInstructions, setShowInstructions] = useState(false);
    const isMobile = useMediaQuery('(max-width: 768px)');
    const isWideDesktop = useMediaQuery('(min-width: 1350px)');

    const copyToClipboard = async () => {
        try {
            await navigator.clipboard.writeText(code);
            setShowCopiedTooltip(true);
            setTimeout(() => setShowCopiedTooltip(false), 2000);
        } catch (err) {
            console.error('Failed to copy code to clipboard:', err);
        }
    };

    return (
        <>
            {!isMobile && <SimpleHeader />}
            <div className={styles.content}>
                <div className={styles.texts}>
                    <Text fw={700} className={styles.lobby_text}>
                        Sala de Espera
                    </Text>
                    <div className={styles.code_container}>
                        <Text fw={700} c="gray" className={styles.code_text}>
                            Código: {code}
                        </Text>
                        <Tooltip
                            label={showCopiedTooltip ? '¡Copiado!' : 'Copiar código'}
                            withArrow
                        >
                            <Button
                                variant="subtle"
                                size="md"
                                onClick={copyToClipboard}
                                className={styles.copy_button}
                            >
                                <IconCopy size={20} />
                            </Button>
                        </Tooltip>
                    </div>
                    <Text fw={500} c="gray" size="md" className={styles.share_text}>
                        ¡Compartí este código con tus amigos para que se unan!
                    </Text>
                </div>
                <div className={styles.main_section}>
                    <div className={styles.info}>
                        {isMobile ? (
                            <div className={styles.tabs_container}>
                                <Tabs defaultValue="players" keepMounted={false}>
                                    <Tabs.List grow>
                                        <Tabs.Tab value="players">
                                            Jugadores ({users.length})
                                        </Tabs.Tab>
                                        <Tabs.Tab value="chat">Chat</Tabs.Tab>
                                    </Tabs.List>
                                    <Tabs.Panel value="players">
                                        <LobbyUserList users={users} />
                                    </Tabs.Panel>
                                    <Tabs.Panel value="chat">
                                        <Chat nickname={currentUser?.nickname || 'Anónimo'} />
                                    </Tabs.Panel>
                                </Tabs>
                            </div>
                        ) : isWideDesktop ? (
                            <>
                                <Chat nickname={currentUser?.nickname || 'Anónimo'} />
                                <LobbyUserList users={users} />
                                <Card className={styles.instructions} radius="lg">
                                    <h4>Instrucciones</h4>
                                    <span>En el tablero vas a ver una grilla con 16 cartas</span>
                                    <span>Un jugador va a ser elegido como maestro de juego</span>
                                    <span>
                                        Al maestro se le va a revelar una carta objetivo secreta
                                    </span>
                                    <span>
                                        En cada ronda, el maestro va a elegir una opción de una
                                        pista binaria
                                    </span>
                                    <span>
                                        Los demás jugadores tienen que eliminar las cartas
                                        incorrectas
                                    </span>
                                    <span>
                                        Ganan si al terminar las 5 rondas solo queda la carta
                                        correcta
                                    </span>
                                </Card>
                            </>
                        ) : (
                            <div className={styles.tabs_and_instructions}>
                                <div className={styles.tabs_container}>
                                    <Tabs defaultValue="players" keepMounted={false}>
                                        <Tabs.List grow>
                                            <Tabs.Tab value="players">
                                                Jugadores ({users.length})
                                            </Tabs.Tab>
                                            <Tabs.Tab value="chat">Chat</Tabs.Tab>
                                        </Tabs.List>
                                        <Tabs.Panel value="players">
                                            <LobbyUserList users={users} />
                                        </Tabs.Panel>
                                        <Tabs.Panel value="chat">
                                            <Chat nickname={currentUser?.nickname || 'Anónimo'} />
                                        </Tabs.Panel>
                                    </Tabs>
                                </div>
                                <Card className={styles.instructions} radius="lg">
                                    <h4>Instrucciones</h4>
                                    <span>En el tablero vas a ver una grilla con 16 cartas</span>
                                    <span>Un jugador va a ser elegido como maestro de juego</span>
                                    <span>
                                        Al maestro se le va a revelar una carta objetivo secreta
                                    </span>
                                    <span>
                                        En cada ronda, el maestro va a elegir una opción de una
                                        pista binaria
                                    </span>
                                    <span>
                                        Los demás jugadores tienen que eliminar las cartas
                                        incorrectas
                                    </span>
                                    <span>
                                        Ganan si al terminar las 5 rondas solo queda la carta
                                        correcta
                                    </span>
                                </Card>
                            </div>
                        )}
                    </div>
                    {isAdmin && (
                        <div className={styles.start_div}>
                            <Button
                                onClick={onStartGame}
                                className={styles.start_button}
                                disabled={users.length < 2}
                            >
                                Iniciar Juego
                            </Button>
                        </div>
                    )}
                </div>
                {isMobile && (
                    <div className={styles.mobile_info_bar}>
                        <ActionIcon
                            variant="filled"
                            size="xl"
                            radius="xl"
                            className={styles.floating_info}
                            aria-label="Ver instrucciones"
                            onClick={() => setShowInstructions(true)}
                        >
                            <IconInfoCircle size={22} />
                        </ActionIcon>
                    </div>
                )}
            </div>

            {/* Instructions Modal */}
            <Modal
                opened={showInstructions}
                onClose={() => setShowInstructions(false)}
                title="Cómo jugar"
                centered
                fullScreen={false}
                zIndex={10010}
                size={isMobile ? '90%' : 520}
                yOffset={0}
                radius="lg"
                overlayProps={{ opacity: 0.55, blur: 2, zIndex: 10000 }}
                portalProps={{ target: document.body }}
                transitionProps={{ duration: 150 }}
                classNames={{
                    content: styles.modal_content,
                    header: styles.modal_header,
                    title: styles.modal_title,
                    body: styles.modal_body,
                }}
            >
                <Modal.Body>
                    <div className={styles.instructions_modal}>
                        <h4>Instrucciones</h4>
                        <span>En el tablero vas a ver una grilla con 16 cartas</span>
                        <span>Un jugador va a ser elegido como maestro de juego</span>
                        <span>Al maestro se le va a revelar una carta objetivo secreta</span>
                        <span>
                            En cada ronda, el maestro va a elegir una opción de una pista binaria
                        </span>
                        <span>Los demás jugadores tienen que eliminar las cartas incorrectas</span>
                        <span>Ganan si al terminar las 5 rondas solo queda la carta correcta</span>
                    </div>
                </Modal.Body>
            </Modal>
        </>
    );
};

export default LobbyScreen;
