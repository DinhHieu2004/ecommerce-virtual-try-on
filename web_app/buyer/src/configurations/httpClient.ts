import axios, { type InternalAxiosRequestConfig } from "axios";
import { CONFIG } from "./configuration";

type AuthData = {
  token?: string;
  expiryTime?: string | null;
};

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _authRetry?: boolean;
};

const readAuthData = (): AuthData | null => {
  const raw = localStorage.getItem("authData");
  if (!raw) return null;

  try {
    return JSON.parse(raw) as AuthData;
  } catch {
    localStorage.removeItem("authData");
    return null;
  }
};

const httpClient = axios.create({
  baseURL: CONFIG.API_GATEWAY,
  timeout: 30000,
});

httpClient.interceptors.request.use(
  (config) => {
    const authData = readAuthData();
    if (authData?.token) {
      config.headers.Authorization = `Bearer ${authData.token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

httpClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config as RetryableRequestConfig | undefined;
    const requestUrl = request?.url;
    const isUnauthorized = error.response?.status === 401;
    const isAuthEndpoint = requestUrl?.startsWith("/identity/auth/");

    if (request && isUnauthorized && !isAuthEndpoint && !request._authRetry) {
      const token = readAuthData()?.token;
      if (token) {
        request._authRetry = true;
        request.headers.Authorization = `Bearer ${token}`;
        return httpClient(request);
      }
    }

    return Promise.reject(error);
  }
);

export default httpClient;
