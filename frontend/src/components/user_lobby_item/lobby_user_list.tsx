import { Card, Stack, Text } from '@mantine/core';
import type { LobbyUser } from './user_lobby_item';
import UserLobbyItem from './user_lobby_item';

interface LobbyUserListProps {
    users: LobbyUser[];
    isCurrentUserAdmin?: boolean;
    onKickPlayer?: (socketId: string) => void;
}

const LobbyUserList: React.FC<LobbyUserListProps> = ({ users, isCurrentUserAdmin, onKickPlayer }) => {
    return (
        <Card radius="lg" style={{ height: '100%', overflowY: 'auto' }}>
            <Text fw={700} size="lg">
                Jugadores ({users.length})
            </Text>
            <br />
            <Stack gap="xs">
                {users.map((user) => (
                    <UserLobbyItem
                        key={user.socketId}
                        nickname={user.nickname}
                        isAdmin={user.isAdmin}
                        isPlayer={user.isPlayer}
                        socketId={user.socketId}
                        isCurrentUserAdmin={isCurrentUserAdmin}
                        onKickPlayer={onKickPlayer}
                    />
                ))}
            </Stack>
        </Card>
    );
};

export default LobbyUserList;
