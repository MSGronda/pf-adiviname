import redis from '../redis/redis_client';
import { generateRandomCode } from '../utils/codeUtils';

const PREFIX = 'room:';
export const ACTIVE_ROOM_CODES = 'activeRoomCodes'

export const createRoom = async (code: string, creatorId: string) => {
  const key = `${PREFIX}${code}:state`;
  const exists = await redis.exists(key);
  if (exists) throw new Error('Room already exists');

  await redis.hset(key, {
    admin: creatorId,
    players: JSON.stringify([creatorId]),
    status: 'waiting',
  });

  return code;
};

export const joinRoom = async (code: string, playerId: string) => {
  const key = `${PREFIX}${code}:state`;
  const state = await redis.hgetall(key);
  if (!state) throw new Error('Room not found');

  const players = JSON.parse(state.players || '[]');
  players.push(playerId);
  await redis.hset(key, 'players', JSON.stringify(players));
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
