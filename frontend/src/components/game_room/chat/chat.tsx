import { Box, Button, Group, Paper, ScrollArea, Stack, Text } from '@mantine/core';
import React from 'react';
import { useSocket } from '../../../web_sockets/socketProvider';
import { WSEvents } from '../../../web_sockets/WSEvents';
import styles from './chat.module.css';

interface ChatMessage {
    nickname: string;
    text: string;
    timestamp: number;
    senderSocketId?: string;
}

interface ChatProps {
    nickname: string;
}

const Chat: React.FC<ChatProps> = ({ nickname }) => {
    const socket = useSocket();
    const [messages, setMessages] = React.useState<ChatMessage[]>([]);
    const [text, setText] = React.useState('');
    const viewport = React.useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        if (viewport.current) {
            viewport.current.scrollTo({ top: viewport.current.scrollHeight, behavior: 'smooth' });
        }
    };

    React.useEffect(() => {
        if (!socket) {
            return;
        }

        const handleHistory = (data: { messages: ChatMessage[] }) => {
            setMessages(data.messages || []);
            requestAnimationFrame(() => {
                scrollToBottom();
            });
        };

        const handleIncoming = (msg: ChatMessage) => {
            setMessages(prev => [...prev, msg]);
            requestAnimationFrame(() => {
                scrollToBottom();
            });
        };

        socket.on(WSEvents.CHAT_HISTORY, handleHistory);
        socket.on(WSEvents.CHAT_MESSAGE_BROADCAST, handleIncoming);

        // Request history on mount to recover after screen switches
        socket.emit(WSEvents.GET_CHAT_HISTORY);

        return () => {
            socket.off(WSEvents.CHAT_HISTORY, handleHistory);
            socket.off(WSEvents.CHAT_MESSAGE_BROADCAST, handleIncoming);
        };
    }, [socket]);

    React.useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const send = () => {
        if (!text.trim()) {
            return;
        }
        socket?.emit(WSEvents.CHAT_MESSAGE, { text });
        const optimisticMessage: ChatMessage = {
            nickname: nickname,
            text: text,
            timestamp: Date.now(),
            senderSocketId: socket?.id,
        };
        setMessages(prev => [...prev, optimisticMessage]);
        setText('');
        requestAnimationFrame(() => {
            scrollToBottom();
        });
    };

    return (
        <Stack gap="sm" className={styles.chat_container}>
            <ScrollArea className={styles.messages} viewportRef={viewport} h={350}>
                <Stack gap="xxs" p="xs">
                    {messages.map((m, idx) => {
                        const isMe =
                            m.senderSocketId && socket?.id
                                ? m.senderSocketId === socket.id
                                : m.nickname === nickname;
                        return (
                            <Box
                                key={idx}
                                className={`${styles.message_wrapper} ${
                                    isMe ? styles.my_message : styles.other_message
                                }`}
                            >
                                <Paper
                                    withBorder
                                    shadow="xs"
                                    p={6}
                                    radius="md"
                                    className={styles.message_card}
                                >
                                    <Stack gap={1}>
                                        <Group justify="space-between">
                                            <Text size="xs" fw={700} c={isMe ? 'blue' : 'green'}>
                                                {m.nickname}
                                            </Text>
                                            <Text size="xs" c="dimmed">
                                                {new Date(m.timestamp).toLocaleTimeString([], {
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                })}
                                            </Text>
                                        </Group>
                                        <Text size="sm" style={{ whiteSpace: 'pre-wrap' }}>
                                            {m.text}
                                        </Text>
                                    </Stack>
                                </Paper>
                            </Box>
                        );
                    })}
                </Stack>
            </ScrollArea>

            <Group gap="sm" align="center" wrap="nowrap" className={styles.input_row}>
                <input
                    className={styles.input}
                    placeholder="Escribe un mensaje..."
                    value={text}
                    onKeyDown={e => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            send();
                        }
                    }}
                    onChange={e => setText(e.currentTarget.value)}
                />
                <Button className={styles.send_button} onClick={send} disabled={!text.trim()}>
                    Enviar
                </Button>
            </Group>
        </Stack>
    );
};

export default Chat;
