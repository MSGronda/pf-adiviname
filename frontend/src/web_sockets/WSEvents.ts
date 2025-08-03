export const WSEvents = {
    // Client => Server
    JOIN_ROOM: 'join_room',
    RECONNECT: 'reconnect',
    START_GAME: 'start_game',
    SELECT_HINT: 'select_hint',
    VOTE_CARD: 'vote_card',
    SUBMIT_CLUE: 'submit_clue',
    GET_PLAYERS: 'get_players',
    LEAVE_GAME: 'leave_game',

    // Server => Client
    JOINED: 'joined',
    USER_JOINED: 'user_joined',
    RECONNECTED: 'reconnected',
    LOBBY_STATE: 'lobby_state',
    GAME_STATE: 'game_state',
    USER_LEFT: 'user_left',
    GAME_STARTED: 'game_started',
    SECRET_CARD: 'secret_card',
    HINT_SELECTED: 'hint_selected',
    DISCUSSION_TIME: 'discussion_time',
    VOTING_TIME: 'voting_time',
    VOTING_ENDED: 'voting_ended',
    CARD_VOTED: 'card_voted',
    DISCARDED_CARDS: 'discarded_cards',
    NEXT_ROUND_STARTED: 'next_round_started',
    GAME_ENDED: 'game_ended',
    PLAYERS_LIST: 'players_list',
    PLAYER_LEFT_GAME: 'player_left_game',
    ERROR: 'error'
};