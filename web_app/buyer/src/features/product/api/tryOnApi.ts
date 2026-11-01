import axios, { AxiosError } from "axios";
import httpClient from "../../../configurations/httpClient";
import { API } from "../../../configurations/configuration";

const TRY_ON_TIMEOUT_MS = 10 * 60 * 1000;

export interface TryOnRequest {
  userImage: File;
  productImage: File;
  tryOnType: string;
}

export const tryOnApi = {
  createTryOnPreview: async ({ userImage, productImage, tryOnType }: TryOnRequest): Promise<string> => {
    try {
      const response = await httpClient.postForm<Blob>(
        `${API.PRODUCT.BASE}/try-on`,
        {
          userImage,
          productImage,
          tryOnType,
        },
        {
          responseType: "blob",
          timeout: TRY_ON_TIMEOUT_MS,
        }
      );

      const blob = response.data;
      return URL.createObjectURL(blob);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = await extractAxiosErrorMessage(error);
        throw new Error(message);
      }

      throw error;
    }
  },
};

const extractAxiosErrorMessage = async (error: AxiosError<Blob>) => {
  const data = error.response?.data;
  if (!data) {
    return error.message || "Thử đồ thất bại.";
  }

  try {
    const text = await data.text();
    const parsed = JSON.parse(text) as { message?: string; code?: number };
    if (parsed?.message) {
      return parsed.message;
    }
  } catch {
    try {
      const text = await data.text();
      if (text) {
        return text;
      }
    } catch {
      // Fall through to generic message.
    }
  }

  return error.message || "Thử đồ thất bại.";
};
