import { BaseApiService } from "./base_api_service";

export class UserService extends BaseApiService {
    public static initiateGoogleLogin(): void {
        window.location.href = `${this.API_URL}/auth/google`;
    }
    public static handleOAuthCallback(): string | null {
        const urlParams = new URLSearchParams(window.location.search);
        const token = urlParams.get('token');
        
        if (token) {
            this.setAccessToken(token);
            // Clean up the URL by removing the token parameter
            window.history.replaceState({}, document.title, window.location.pathname);
            return token;
        }
        
        return null;
    }

    public static async logout(): Promise<void> {
        try {
            await this.fetchWithAuth('auth/logout', {
                method: 'POST'
            });
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            // Always clear the access token, even if the request fails
            this.clearAccessToken();
        }
    }

    public static isAuthenticated(): boolean {
        return this.accessToken !== null;
    }

    public static getAccessToken(): string | null {
        return this.accessToken;
    }
}