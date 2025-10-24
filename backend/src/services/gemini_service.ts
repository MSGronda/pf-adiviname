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
        this.model = this.genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    }

    public async generateCards(request: GeminiRequest): Promise<GeminiResponse> {
        try {
            this.logger.info(
                `Generating cards with Gemini [prompt length=${request.prompt.length}]`
            );
            const geminiResponse = await this.geminiCardGeneration(request);
            
            // Check if Gemini rejected the request due to inappropriate content
            if (this.isContentRejected(geminiResponse.content)) {
                throw new GeminiApiException('No se pudo generar un mazo con ese tema. Por favor, elige un tema apropiado y positivo para crear un ambiente seguro y saludable para todos.');
            }
            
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
            
            // Check if Gemini rejected the request due to inappropriate content
            if (this.isContentRejected(geminiResponse.content)) {
                throw new GeminiApiException('No se pudo generar pistas para ese tema. Por favor, elige un tema apropiado y positivo para crear un ambiente seguro y saludable para todos.');
            }
            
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

        if (prompt) {
            prompt = `Generate exactly 16 distinct entities related to the theme of "${prompt}". 

Format each entity as:
**Entity:** [Entity Name] **Type:** [Brief Type Description]

Requirements:
- The language used must only be Spanish.
- Each entity should be on its own line
- Use only the entity name (e.g., "Batman", "Gotham City", "Batmobile")
- Ensure all 16 entities are unique and clearly fit the theme
- Include a variety of entity types (characters, places, objects, concepts, etc.)
- Do not include any additional formatting or explanations
- Ensure all content is appropriate, family-friendly, and positive
- Avoid any violent, offensive, discriminatory, or inappropriate content
- Focus on educational, entertaining, or culturally positive themes`;
        } else {
            prompt = `Generate exactly 16 distinct entities related to a generic theme. 

Format each entity as:
**Entity:** [Entity Name] **Type:** [Brief Type Description]

Requirements:
- The language used must only be Spanish.
- Each entity should be on its own line
- Use only the entity name (e.g., "Batman", "Gotham City", "Batmobile")
- Ensure all 16 entities are unique and clearly fit the theme
- Include a variety of entity types (characters, places, objects, concepts, etc.)
- Do not include any additional formatting or explanations
- Ensure all content is appropriate, family-friendly, and positive
- Avoid any violent, offensive, discriminatory, or inappropriate content
- Focus on educational, entertaining, or culturally positive themes`;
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
        return `Generate exactly 5 binary hint pairs for the theme "${request.prompt}". 

Format each hint pair as:
hint1-hint2

Requirements:
- The language used must only be Spanish.
- Each hint pair should be on its own line
- Use the format: word1-word2 (e.g., "hot-cold", "day-night", "big-small")
- Hints should be opposing concepts that help players guess cards
- Make hints relevant to the theme but general enough to apply to multiple cards
- Examples: "hero-villain", "indoor-outdoor", "ancient-modern", "loud-quiet", "sweet-sour"
- Do not include numbering or additional formatting
- Ensure all hints are appropriate, family-friendly, and positive
- Avoid any violent, offensive, discriminatory, or inappropriate content
- Focus on educational, entertaining, or culturally positive themes`;
    }

    private isContentRejected(content: string): boolean {
        const rejectionPatterns = [
            /cannot fulfill this request/i,
            /i cannot/i,
            /i'm not able to/i,
            /i'm unable to/i,
            /i can't/i,
            /inappropriate/i,
            /harmful/i,
            /offensive/i,
            /discriminatory/i,
            /racist/i,
            /hateful/i,
            /violent/i,
            /explicit/i,
            /adult content/i,
            /sensitive/i,
            /problematic/i,
            /concerning/i,
            /against my guidelines/i,
            /against my policies/i,
            /not appropriate/i,
            /not suitable/i,
            /not allowed/i,
            /prohibited/i,
            /restricted/i,
            /blocked/i,
            /filtered/i,
            /rejected/i,
            /declined/i,
            /refused/i
        ];

        const lowerContent = content.toLowerCase();
        return rejectionPatterns.some(pattern => pattern.test(lowerContent));
    }
}

export const geminiService = new GeminiService();
