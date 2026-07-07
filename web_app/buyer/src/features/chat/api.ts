import httpClient from "../../configurations/httpClient";
import { CONFIG, API } from "../../configurations/configuration";
import axios from "axios";
import type {
  ChatMessage,
  Conversation,
  AiChatRequest,
  AiChatResponse,
  CreateConversationRequest,
  SendMessageRequest,
} from "./types";

type ApiResponse<T> = {
  code?: number;
  message?: string;
  result?: T;
};

const getApiErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError<ApiResponse<unknown>>(error)) {
    return error.response?.data?.message || error.message || fallback;
  }

  return error instanceof Error ? error.message : fallback;
};

const getStoredToken = () => {
  const raw = localStorage.getItem("authData");
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as { token?: string };
    return parsed.token ?? null;
  } catch {
    return null;
  }
};

export async function createConversation(participantId: string): Promise<Conversation> {
  const body: CreateConversationRequest = {
    type: "DIRECT",
    participantIds: [participantId],
  };

  const response = await httpClient.post<ApiResponse<Conversation>>(
    `${API.CHAT.CONVERSATIONS}/create`,
    body,
  );

  if (!response.data.result) {
    throw new Error(response.data.message || "Khong the tao cuoc tro chuyen.");
  }

  return response.data.result;
}

export async function loadMyConversations(): Promise<Conversation[]> {
  const response = await httpClient.get<ApiResponse<Conversation[]>>(
    `${API.CHAT.CONVERSATIONS}/my-conversations`,
  );

  return response.data.result ?? [];
}

export async function markConversationRead(conversationId: string): Promise<Conversation> {
  const response = await httpClient.post<ApiResponse<Conversation>>(
    `${API.CHAT.CONVERSATIONS}/${conversationId}/read`,
  );

  if (!response.data.result) {
    throw new Error(response.data.message || "Khong the danh dau da doc.");
  }

  return response.data.result;
}

export async function loadConversationMessages(conversationId: string): Promise<ChatMessage[]> {
  const response = await httpClient.get<ApiResponse<ChatMessage[]>>(
    `${API.CHAT.MESSAGES}?conversationId=${conversationId}`,
  );

  return response.data.result ?? [];
}

export async function sendMessage(request: SendMessageRequest): Promise<ChatMessage> {
  const response = await httpClient.post<ApiResponse<ChatMessage>>(
    `${API.CHAT.MESSAGES}/create`,
    request,
  );

  if (!response.data.result) {
    throw new Error(response.data.message || "Khong the gui tin nhan.");
  }

  return response.data.result;
}

export async function sendAiMessage(request: AiChatRequest): Promise<AiChatResponse> {
  try {
    const response = await httpClient.post<ApiResponse<AiChatResponse>>(
      API.CHAT.AI_MESSAGE,
      request,
    );

    if (!response.data.result) {
      throw new Error(response.data.message || "Khong the goi tro ly AI.");
    }

    return response.data.result;
  } catch (error) {
    throw new Error(getApiErrorMessage(error, "Khong the goi tro ly AI."));
  }
}

export function buildChatWebSocketUrl(conversationId?: string | null) {
  const token = getStoredToken();
  if (!token) {
    return null;
  }

  const url = new URL(CONFIG.CHAT_WS_URL);
  url.searchParams.set("token", token);

  if (conversationId) {
    url.searchParams.set("conversationId", conversationId);
  }

  return url.toString();
}
