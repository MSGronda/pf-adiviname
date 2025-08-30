export interface GeminiRequest {
    prompt: string;
    roomCode?: string;
}

export interface GeminiResponse {
    id: string;
    content: string;
    timestamp: Date;
    prompt: string;
}
