import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';
import Environment from '../environment/environment';
import logger from '../logger/logger';
import { GeminiRequest, GeminiResponse } from '../models/gemini';
import { v4 as uuidv4 } from 'uuid';
import { GeminiApiException } from '../exceptions/gemini_exceptions';

export class GeminiService {
    private logger = logger.child({ label: this.constructor.name });
    private genAI: GoogleGenerativeAI;
    private model: GenerativeModel;

    constructor() {
        this.genAI = new GoogleGenerativeAI(Environment.gemini.apiKey);
        this.model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    }

    public async generateCards(request: GeminiRequest): Promise<GeminiResponse> {
        try {
            this.logger.info(
                `Generating cards with Gemini [prompt length=${request.prompt.length}]`
            );
            const geminiResponse = await this.geminiCardGeneration(request);
            this.logger.info(`Cards generated [responseId=${geminiResponse.id}]`);
            return geminiResponse;
        } catch (error: any) {
            this.logger.error(`Error while generating cards: ${error.message}`);
            throw error;
        }
    }

    public async generateHints(request: GeminiRequest): Promise<GeminiResponse> {
        try {
            this.logger.info(
                `Generating hints with Gemini [prompt length=${request.prompt.length}]`
            );
            const geminiResponse = await this.geminiHintsGeneration(request);
            this.logger.info(`Hints generated [responseId=${geminiResponse.id}]`);
            return geminiResponse;
        } catch (error: any) {
            this.logger.error(`Error while generating hints: ${error.message}`);
            throw error;
        }
    }

    public async geminiCardGeneration(request: GeminiRequest): Promise<GeminiResponse> {
        try {
            this.logger.info('Calling Gemini for room', { roomCode: request.roomCode });

            const prompt = this.buildCardPrompt(request);
            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            const content = response.text();

            const geminiResponse: GeminiResponse = {
                id: uuidv4(),
                content: content.trim(),
                timestamp: new Date(),
                prompt: request.prompt,
            };

            return geminiResponse;
        } catch (error: any) {
            this.logger.error(`Error generating content with Gemini: ${error.message}`);
            throw new GeminiApiException(`Failed to generate content: ${error.message}`);
        }
    }

    private buildCardPrompt(request: GeminiRequest): string {
        let prompt = request.prompt;

        // falta agregarle al prompt como queremos el formato para que nos devuelva las cartas
        if (prompt) {
            prompt = `Generate exactly 16 distinct entities related to the theme of ${prompt}. Each entity should be presented in its own individual card. The entities should encompass a broad variety of relevant types. Ensure all 16 entities are unique and clearly fit the specified theme.`;
        } else {
            prompt = `Generate exactly 16 distinct entities related to a generic theme. Each entity should be presented in its own individual card. The entities should encompass a broad variety of relevant types. Ensure all 16 entities are unique and clearly fit the specified theme.`;
        }

        return prompt;
    }

    private async geminiHintsGeneration(request: GeminiRequest): Promise<GeminiResponse> {
        try {
            this.logger.info('Calling Gemini for hints', { roomCode: request.roomCode });

            const prompt = this.buildHintsPrompt(request);
            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            const content = response.text();

            const geminiResponse: GeminiResponse = {
                id: uuidv4(),
                content: content.trim(),
                timestamp: new Date(),
                prompt: request.prompt,
            };

            return geminiResponse;
        } catch (error: any) {
            this.logger.error(`Error generating content with Gemini: ${error.message}`);
            throw new GeminiApiException(`Failed to generate content: ${error.message}`);
        }
    }
    private buildHintsPrompt(request: GeminiRequest): string {
        return `I need 5 binary hints for ${request.prompt}. The hints should be opposing concepts, similar to 'hot-cold' or 'night-day,' to help players guess the card. The hints should encompass a variety of subjects.`;
    }
}

export const geminiService = new GeminiService();
