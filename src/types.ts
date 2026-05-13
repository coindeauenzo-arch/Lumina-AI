export type Role = 'user' | 'assistant';

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: number;
  responseTime?: number;
  groundingMetadata?: {
    groundingChunks?: {
      web?: {
        uri: string;
        title: string;
      };
    }[];
  };
}

export interface ChatConfig {
  systemInstruction: string;
  temperature: number;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
  config: ChatConfig;
}

export interface ChatState {
  conversations: Conversation[];
  activeConversationId: string | null;
  isTyping: boolean;
  error: string | null;
  config: ChatConfig;
  quickReplies: string[];
}
