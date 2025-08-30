export function decodeJoinToken(token: string): { sessionId: string } | null {
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        return { sessionId: payload.sessionId };
    } catch (err) {
        console.warn('Failed to decode join token', err);
        return null;
    }
}
