import axios from "axios";
import type { InternalAxiosRequestConfig } from "axios";
import { API, CONFIG } from "./configuration";

const AUTH_STORAGE_KEY = "adminAuthData";
const AUTH_EXPIRED_EVENT = "admin-auth-expired";

type StoredAuthData = {
  token?: string;
  expiryTime?: string | null;
};

type RefreshResponse = {
  code?: number;
  message?: string;
  result?: StoredAuthData;
};

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _adminRefreshRetried?: boolean;
};

const readStoredAuthData = (): StoredAuthData | null => {
  const raw = localStorage.getItem(AUTH_STORAGE_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as StoredAuthData;
  } catch {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
};

const expireAdminSession = () => {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
};

let refreshPromise: Promise<string> | null = null;

const refreshAccessToken = async (): Promise<string> => {
  if (refreshPromise) return refreshPromise;

  const currentToken = readStoredAuthData()?.token;
  if (!currentToken) {
    throw new Error("Khong tim thay phien dang nhap admin.");
  }

  refreshPromise = axios
    .post<RefreshResponse>(`${CONFIG.API_GATEWAY}${API.AUTH.REFRESH}`, { token: currentToken }, {
      timeout: 30000,
      headers: { "Content-Type": "application/json" },
    })
    .then((response) => {
      const refreshedAuth = response.data.result;
      if (response.data.code !== 1000 || !refreshedAuth?.token) {
        throw new Error(response.data.message || "Khong the lam moi phien dang nhap admin.");
      }

      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(refreshedAuth));
      return refreshedAuth.token;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
};

const httpClient = axios.create({
  baseURL: CONFIG.API_GATEWAY,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

httpClient.interceptors.request.use(
  (config) => {
    const authData = readStoredAuthData();
    config.headers = config.headers ?? {};

    if (authData) {
      if (authData.token) {
        if ("set" in config.headers && typeof config.headers.set === "function") {
          config.headers.set("Authorization", `Bearer ${authData.token}`);
        } else {
          (config.headers as Record<string, string>).Authorization = `Bearer ${authData.token}`;
        }
      }
    }

    return config;
  },
  (error) => Promise.reject(error),
);

httpClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      const data = error.response?.data as { message?: string } | undefined;
      const requestConfig = error.config as RetryableRequestConfig | undefined;

      if (status === 401 && requestConfig && !requestConfig._adminRefreshRetried) {
        requestConfig._adminRefreshRetried = true;

        try {
          const refreshedToken = await refreshAccessToken();
          requestConfig.headers = requestConfig.headers ?? {};
          requestConfig.headers.set("Authorization", `Bearer ${refreshedToken}`);
          return httpClient(requestConfig);
        } catch {
          expireAdminSession();
        }
      }

      const fallbackMessage =
        status === 401
          ? "Phien dang nhap da het han. Vui long dang nhap lai."
          : status === 403
            ? "Ban khong co quyen thuc hien thao tac nay."
            : "Khong the ket noi den may chu.";

      return Promise.reject(new Error(data?.message || fallbackMessage));
    }

    return Promise.reject(error);
  },
);

export default httpClient;
