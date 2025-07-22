export const WSEvents = {
    // Client => Server
    JOIN_ROOM: 'join_room',
    START_GAME: 'start_game',
    RECONNECT: 'reconnect',
    SELECT_HINT: 'select_hint',     // Game master selects hint
    VOTE_CARD: 'vote_card',
    SUBMIT_CLUE: 'submit_clue',

    // Server => Client
    JOINED: 'joined',
    USER_JOINED: 'user_joined',
    RECONNECTED: 'reconnected',
    LOBBY_STATE: 'lobby_state',
    USER_LEFT: 'user_left',
    GAME_STARTED: 'game_started',
    SECRET_CARD: 'secret_card',
    HINT_SELECTED: 'hint_selected',
    DISCUSSION_TIME: 'discussion_time',
    CARD_VOTED: 'card_voted',
    ERROR: 'error',
}