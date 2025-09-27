export const WSEvents = {
    // Client => Server
    JOIN_ROOM: 'join_room',
    KICK_PLAYER: 'kick_player',
    CHANGE_DECK: 'change_deck',
    START_GAME: 'start_game',
    RECONNECT: 'reconnect',
    SELECT_HINT: 'select_hint', // Game master selects hint
    VOTE_CARD: 'vote_card',
    SUBMIT_CLUE: 'submit_clue',
    START_NEW_GAME: 'start_new_game', // sends players to lobby
    GET_PLAYERS: 'get_players', // Get current players in game
    LEAVE_GAME: 'leave_game', // Player wants to leave the game

    // Server => Client
    JOINED: 'joined',
    USER_JOINED: 'user_joined',
    RECONNECTED: 'reconnected',
    LOBBY_STATE: 'lobby_state',
    GAME_STATE: 'game_state',
    USER_LEFT: 'user_left',
    DECK_CHANGED: 'deck_changed',
    PLAYER_KICKED: 'player_kicked',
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
    PLAYERS_LIST: 'players_list', // Send current players list
    PLAYER_LEFT_GAME: 'player_left_game', // Player left the game
    NEW_GAME_STARTED: 'new_game_started',
    JOIN_ROOM_ERROR: 'join_room_error',
    RECONNECT_ERROR: 'reconnect_error',
    GAME_ERROR: 'game_error',
    ROOM_CLOSED: 'room_closed', // Room closed by admin in lobby
    ATTEMPTING_RECONNECT: 'attempting_reconnect',
    RECONNECT_SUCCESS: 'reconnect_success',
    CHAT_MESSAGE: 'chat_message', // Client => Server to post a message
    CHAT_MESSAGE_BROADCAST: 'chat_message_broadcast', // Server => Client broadcasted message
    CHAT_HISTORY: 'chat_history', // Server => Client initial history on join/reconnect
    GET_CHAT_HISTORY: 'get_chat_history', // Client => Server request chat history on demand
};
