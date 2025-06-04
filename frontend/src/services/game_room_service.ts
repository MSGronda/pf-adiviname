import axios from 'axios';
import { API_URL } from './api';

const API_ENDPOINT = 'game-room'

export class GameRoomService {
  public async validateRoom(code: string) {
    try {
      const response = await axios.get(`${API_URL}/${API_ENDPOINT}/${code}`, {
        params: { code },
      });
      return response.data;
    } catch (error: any) {
      // Re-throw to handle in component
      throw error;
    }
  };

  public async joinRoom(code: string, nickname: string) {
    try {
      const response = await axios.post(`${API_URL}/${API_ENDPOINT}/${code}/players`, {
        nickname
      })
      return response.data;
    } catch (error: any) {
      // TODO esta bien esto??
      throw error;
    }
  }
}

export const gameRoomService = new GameRoomService();


