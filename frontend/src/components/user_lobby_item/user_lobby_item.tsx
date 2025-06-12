import { Card, Pill, Text } from "@mantine/core";
import styles from "./user_lobby_item.module.css"

export interface LobbyUser {
    nickname: string;
    isAdmin: boolean;
    isPlayer: boolean;
    socketId: string
}

const UserLobbyItem: React.FC<LobbyUser> = ({
    nickname,
    isAdmin,
    isPlayer,
    socketId
}) => {
    return (
        <Card className={styles.item} radius="lg" withBorder id={socketId}>
            <div className={styles.name}>
                <Text fw={700} size="sm">{nickname}</Text>
                {isPlayer && <Text fw={700} size="sm">(tú)</Text>}
            </div>
            {isAdmin && <Pill bg="#DC4925" c="white" fw={500}>Admin</Pill>}
        </Card>
    )
}

export default UserLobbyItem;