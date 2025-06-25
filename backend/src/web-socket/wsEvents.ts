export const WSEvents = {
    // Client => Server
    JOIN_ROOM: 'join_room',
    START_GAME: 'start_game',
    RECONNECT: 'reconnect',
    SUBMIT_CLUE: 'submit_clue',


    // Server => Client
    JOINED: 'joined',
    USER_JOINED: 'user_joined',
    RECONNECTED: 'reconnected',
    LOBBY_STATE: 'lobby_state',
    USER_LEFT: 'user_left',
    GAME_STARTED: 'game_started',
    ERROR: 'error',
}