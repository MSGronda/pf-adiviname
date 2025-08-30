import { BaseApiService } from './base_api_service';

// = = = = = User Profile Interface = = = = =
export interface UserProfile {
    googleId: string;
    username: string;
    email: string;
    photourl: string;
}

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
                method: 'POST',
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

    public static getUserProfile(): UserProfile | null {
        if (!this.accessToken) {
            return null;
        }

        try {
            const payload = this.decodeJwtPayload(this.accessToken);
            return payload.user || null;
        } catch (error) {
            console.error('Error decoding token:', error);
            return null;
        }
    }

    private static decodeJwtPayload(token: string): any {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        const jsonPayload = decodeURIComponent(
            atob(base64)
                .split('')
                .map(function (c) {
                    return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
                })
                .join('')
        );

        return JSON.parse(jsonPayload);
    }
}
