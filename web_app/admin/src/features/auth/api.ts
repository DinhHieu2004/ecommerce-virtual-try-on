import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";

export interface LoginRequest {
  username: string;
  password: string;
  deviceInfo?: string;
}

export interface AuthResponse {
  token: string;
  expiryTime: string | null;
}

export interface PermissionResponse {
  name: string;
}

export interface RoleResponse {
  name: string;
  description?: string | null;
  permissions?: PermissionResponse[];
}

export interface UserResponse {
  id: string;
  username: string;
  email: string;
  emailVerified: boolean;
  status: "ACTIVE" | "BANNED" | "INACTIVE";
  roles: RoleResponse[];
  permissions?: string[];
}

export interface ApiResponse<T> {
  code?: number;
  result?: T;
  message?: string;
}

const AUTH_STORAGE_KEY = "adminAuthData";

export const authApi = {
  login: async (data: LoginRequest): Promise<ApiResponse<AuthResponse>> => {
    const response = await httpClient.post<ApiResponse<AuthResponse>>(API.AUTH.LOGIN, data);
    return response.data;
  },

  getCurrentUser: async (): Promise<ApiResponse<UserResponse>> => {
    const response = await httpClient.get<ApiResponse<UserResponse>>(API.AUTH.MY_INFO);
    return response.data;
  },

  logout: async (): Promise<ApiResponse<void>> => {
    const response = await httpClient.post<ApiResponse<void>>(API.AUTH.LOGOUT, {});
    return response.data;
  },
};

export const getStoredToken = (): string | null => {
  const raw = localStorage.getItem(AUTH_STORAGE_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as { token?: string };
    return parsed.token ?? null;
  } catch {
    return null;
  }
};

export const saveAuthData = (authResponse: AuthResponse) => {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authResponse));
};

export const clearAuthData = () => {
  localStorage.removeItem(AUTH_STORAGE_KEY);
};
