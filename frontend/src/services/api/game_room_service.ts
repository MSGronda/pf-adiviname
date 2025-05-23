import axios from 'axios';
import { API_URL } from './api';

const API_ENDPOINT = 'game-room'

export async function validateRoom(code: string) {
  try {
    const response = await axios.get(`${API_URL}/${API_ENDPOINT}/validate`, {
        params: { code },
    });
    return response.data;
  } catch (error: any) {
    // Re-throw to handle in component
    throw error;
  }
};

export async function joinRoom(code: string, user_id: string, nickname: string) {
  try {
    const response = await axios.post(`${API_URL}/${API_ENDPOINT}/join`, {
      code,
      user_id,
      nickname
    })
    return response.data;
  } catch (error: any) {
    // TODO esta bien esto??
    throw error;
  }
}
