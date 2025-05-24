import { GameRoomDoesNotExistException, GameRoomIsNotJoinableException, NicknameAlreadyInUseException } from '../exceptions/game_room_exceptions';
import redis from '../database/redis_client';
import { generateRandomCode } from '../utils/codeUtils';
import { generateRandomIdx } from '../utils/randomUtils';

const PREFIX = 'room:';
const META = 'meta';
const PLAYERS = 'players'
export const ACTIVE_ROOM_CODES = 'activeRoomCodes'

export const createRoom = async (code: string, creatorId: string, username: string) => {
  const secret_card_id = generateRandomIdx();

  const meta_key = `${PREFIX}${code}:${META}`;
  const meta_set_exists = await redis.exists(meta_key);
  if (meta_set_exists) throw new Error('Room Meta Set already exists');

  const players_key = `${PREFIX}${code}:${PLAYERS}`;
  const players_set_exists = await redis.exists(players_key);
  if (players_set_exists) throw new Error('Room Players Set already exists');

  await redis.hset(meta_key, {
    admin_id: creatorId,
    secret_key: secret_card_id
    // players: JSON.stringify([creatorId]),
    // status: 'waiting',
  });

  // llenar players set
  const player_data = {
    username,
    isAdmin: true
  }
  await redis.hset(players_key, creatorId, JSON.stringify(player_data))

  // TODO llenar otros sets, ya cargar cartas, pistas etc.

  return code;
};

// Checks that room is valid and joinable
export const validateRoom = async (code: string) => {
  const players_key = `${PREFIX}${code}:${PLAYERS}`;

  const exists = await redis.exists(players_key)
  if (!exists) {
    throw new GameRoomDoesNotExistException();
  }

  const joinable = true // TODO, chequear estado de sala
  if (!joinable) {
    throw new GameRoomIsNotJoinableException();
  }
  return;
}

export const joinRoom = async (code: string, playerId: string, nickname: string) => {
  // Chequear que set exista
  const players_key = `${PREFIX}${code}:${PLAYERS}`;
  const players_set_exists = await redis.exists(players_key);
  if (!players_set_exists) throw new Error('Room Players Set doesn\'t exist');

  // TODO - Aseguar que se pueda acceder a la sala
  const joinable = true;
  if (!joinable) {
    throw new GameRoomIsNotJoinableException();
  }

  // Obtener jugadores 
  const currentPlayers = await redis.hgetall(players_key);

  // Asegurar nombre unico
  for (const [, playerDataStr] of Object.entries(currentPlayers)) {
    const playerData = JSON.parse(playerDataStr);
    if (playerData.nickname === nickname) {
      throw new NicknameAlreadyInUseException();
    }
  }

  // Cargar jugador
  const player_data = {
    nickname,
    isAdmin: false
  }
  await redis.hset(players_key, playerId, JSON.stringify(player_data));

  // const key = `${PREFIX}${code}:state`;
  // const state = await redis.hgetall(key);
  // if (!state) throw new Error('Room not found');

  // const players = JSON.parse(state.players || '[]');
  // players.push(playerId);
  // await redis.hset(key, 'players', JSON.stringify(players));
};


export async function generateUniqueRoomCode(length = 6, maxAttempts = 10): Promise<string> {
  for (let i = 0; i < maxAttempts; i++) {
    const code = generateRandomCode(length);
    const exists = await redis.sismember(ACTIVE_ROOM_CODES, code);
    if (!exists) {
      await redis.sadd(ACTIVE_ROOM_CODES, code);
      return code;
    }
  }
  throw new Error('Failed to generate a unique room code after multiple attempts');
}


