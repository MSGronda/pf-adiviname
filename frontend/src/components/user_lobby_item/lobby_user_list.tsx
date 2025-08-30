import { Card, Text, Stack } from '@mantine/core';
import type { LobbyUser } from './user_lobby_item';
import UserLobbyItem from './user_lobby_item';

interface LobbyUserListProps {
    users: LobbyUser[];
}

const LobbyUserList: React.FC<LobbyUserListProps> = ({ users }) => {
    return (
        <Card radius="lg" style={{ minHeight: '20rem', maxHeight: '20rem', overflowY: 'auto' }}>
            <Text fw={700} size="lg">
                Jugadores ({users.length})
            </Text>
            <br />
            <Stack gap="xs">
                {users.map((user, index) => (
                    <UserLobbyItem
                        key={index}
                        nickname={user.nickname}
                        isAdmin={user.isAdmin}
                        isPlayer={user.isPlayer}
                        socketId={user.socketId}
                    />
                ))}
            </Stack>
        </Card>
    );
};

export default LobbyUserList;
