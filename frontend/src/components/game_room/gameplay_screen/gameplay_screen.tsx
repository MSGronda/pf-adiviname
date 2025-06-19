import type { LobbyUser } from "../../user_lobby_item/user_lobby_item"

interface gameplayProps {
    users: LobbyUser[]
}

const GameplayScreen: React.FC<gameplayProps> = ({users}) => {
    return (
        <h1>Gameplay room</h1>
    )
}

export default GameplayScreen;