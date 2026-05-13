import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { ChatConfig } from "../types";

const MODEL_NAME = "gemini-3-flash-preview";

export class AIService {
  private ai: GoogleGenAI;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not defined. Please check your Secrets panel.");
    }
    this.ai = new GoogleGenAI({ apiKey });
  }

  async *sendMessageStream(
    prompt: string, 
    history: { role: string; parts: { text: string }[] }[],
    config: ChatConfig
  ) {
    try {
      const chat = this.ai.chats.create({
        model: MODEL_NAME,
        config: {
          systemInstruction: config.systemInstruction,
          temperature: config.temperature,
          tools: [{ googleSearch: {} }],
        },
        history: history.length > 0 ? history : undefined,
      });

      const streamResponse = await chat.sendMessageStream({ message: prompt });
      
      for await (const chunk of streamResponse) {
        const c = chunk as GenerateContentResponse;
        yield { 
          text: c.text || "", 
          metadata: c.candidates?.[0]?.groundingMetadata 
        };
      }
    } catch (error) {
      console.error("Gemini API Streaming Error:", error);
      throw error;
    }
  }

  async getQuickReplies(history: { role: string; parts: { text: string }[] }[]): Promise<string[]> {
    try {
      const prompt = `Based on the conversation above, suggest exactly 3 very short and relevant follow-up questions or reactions that the user might want to say next. 
      Keep them under 40 characters each. Return ONLY a JSON array of strings. 
      Example format: ["Super, merci !", "Peux-tu approfondir ?", "Et pour la suite ?"]`;
      
      const response = await this.ai.models.generateContent({
        model: MODEL_NAME,
        contents: [
          ...history,
          { role: 'user', parts: [{ text: prompt }] }
        ],
        config: {
          responseMimeType: "application/json",
        }
      });

      const text = response.text?.trim() || "[]";
      return JSON.parse(text);
    } catch (error) {
      console.error("Failed to generate quick replies:", error);
      return [];
    }
  }
}

export const aiService = new AIService();
