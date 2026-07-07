import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";
import type { ApiResponse } from "../auth/api";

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

export async function sendAiMessage(request: AiChatRequest): Promise<AiChatResponse> {
  const response = await httpClient.post<ApiResponse<AiChatResponse>>(API.CHAT.AI_MESSAGE, request);

  if (!response.data.result) {
    throw new Error(response.data.message || "Khong the goi tro ly AI.");
  }

  return response.data.result;
}
