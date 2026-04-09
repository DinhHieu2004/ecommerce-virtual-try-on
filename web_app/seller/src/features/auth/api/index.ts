import httpClient from "../../../configurations/httpClient";
import { API } from "../../../configurations/configuration";

export interface LoginRequest {
  username: string;
  password: string;
  deviceInfo?: string;
}

export interface AuthResponse {
  token: string;
  expiryTime: string | null;
}

export interface ApiResponse<T> {
  code?: number;
  message?: string;
  result?: T;
}

export interface AuthData {
  token: string;
  expiryTime?: string | null;
}

const AUTH_STORAGE_KEY = "authData";

export async function login(request: LoginRequest): Promise<AuthResponse> {
  const response = await httpClient.post<ApiResponse<AuthResponse>>(API.AUTH.LOGIN, request);
  const data = response.data;
  
  if (!data.result?.token) {
    throw new Error(data.message || "Dang nhap that bai.");
  }

  return data.result;
}

export function getStoredAuthData(): AuthData | null {
  const raw = localStorage.getItem(AUTH_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as AuthData;
  } catch {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
}

export function getStoredToken(): string | null {
  return getStoredAuthData()?.token ?? null;
}

export function saveAuthData(authData: AuthData) {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authData));
}

export function clearAuthData() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
}
