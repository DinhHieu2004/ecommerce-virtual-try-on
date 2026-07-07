export interface ChatParticipant {
  userId: string;
  username: string;
  firstName?: string | null;
  lastName?: string | null;
  avatar?: string | null;
}

export interface Conversation {
  id: string;
  type: string;
  participantsHash?: string | null;
  conversationAvatar?: string | null;
  conversationName?: string | null;
  participants: ChatParticipant[];
  unreadCount?: number | null;
  lastReadAt?: string | null;
  createdDate?: string;
  modifiedDate?: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  me: boolean;
  message: string;
  sender: ChatParticipant;
  createdDate?: string;
}

export interface CreateConversationRequest {
  type: "DIRECT" | "GROUP";
  participantIds: string[];
}

export interface SendMessageRequest {
  conversationId: string;
  message: string;
}

export interface AiChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface AiChatRequest {
  message: string;
  history: AiChatTurn[];
}

export interface AiChatResponse {
  message: string;
  model: string;
  createdDate?: string;
}

export interface ChatTarget {
  participantId: string;
  title: string;
  avatar?: string | null;
  threadType?: "DIRECT" | "RETURN" | "COMPLAINT";
  threadLabel?: string | null;
  referenceId?: string | null;
}
