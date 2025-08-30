import type { AxiosRequestConfig, AxiosResponse } from 'axios';
import axios from 'axios';
import Environment from '../environment/environment';

export class BaseApiService {
    protected static API_URL: string = Environment.backend_api_url || 'http://localhost:3000/api';
    private static ACCESS_TOKEN_KEY = 'access_token';

    protected static accessToken: string | null = null;

    static {
        this.accessToken = localStorage.getItem(this.ACCESS_TOKEN_KEY);
    }

    public static async fetchWithoutAuth<T>(
        url: string,
        config: AxiosRequestConfig = {}
    ): Promise<AxiosResponse<T>> {
        return axios({
            ...config,
            url: `${this.API_URL}/${url}`,
            headers: {
                'Content-Type': 'application/json',
                ...config.headers,
            },
        });
    }

    public static async fetchWithAuth<T>(
        url: string,
        config: AxiosRequestConfig = {}
    ): Promise<AxiosResponse<T>> {
        try {
            return await axios({
                ...config,
                url: `${this.API_URL}/${url}`,
                headers: {
                    'Content-Type': 'application/json',
                    ...(this.accessToken && { Authorization: `Bearer ${this.accessToken}` }),
                    ...config.headers,
                },
            });
        } catch (error) {
            if (axios.isAxiosError(error) && error.response?.status === 401) {
                await this.refreshToken();
                return this.fetchWithAuth(url, config);
            }
            throw error;
        }
    }

    private static async refreshToken(): Promise<void> {
        try {
            const response = await axios.post(
                `${this.API_URL}/auth/refresh-token`,
                {},
                {
                    withCredentials: true,
                }
            );
            this.setAccessToken(response.data.accessToken);
        } catch (error) {
            this.clearAccessToken();
            throw new Error('Failed to refresh token');
        }
    }

    public static setAccessToken(token: string): void {
        this.accessToken = token;
        localStorage.setItem(this.ACCESS_TOKEN_KEY, token);
    }

    public static clearAccessToken(): void {
        this.accessToken = null;
        localStorage.removeItem(this.ACCESS_TOKEN_KEY);
    }
}
