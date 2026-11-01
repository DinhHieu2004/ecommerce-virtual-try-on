import httpClient from "../../../configurations/httpClient";
import { API } from "../../../configurations/configuration";

export interface RegisterRequest {
    email: string;
    password: string;
    fullName?: string;
    phone?: string;
}

export interface LoginRequest {
    username: string;
    password: string;
    deviceInfo?: string;
}

export interface RefreshRequest {
    token: string;
}

export interface LogoutRequest {
    token: string;
}

export interface UpdateProfileRequest {
    fullName?: string;
    phone?: string;
}

export interface ChangePasswordRequest {
    currentPassword: string;
    newPassword: string;
}

export interface PasswordResetRequest {
    email: string;
}

export interface PasswordResetConfirmRequest {
    token: string;
    newPassword: string;
}

export interface UserResponse {
    id: string;
    email: string;
    fullName: string;
    phone?: string;
    roles?: string[];
    permissions?: string[];
    createdAt: string;
    updatedAt?: string;
    verified: boolean;
}

export interface ProfileResponse {
    id: string;
    userId: string;
    username: string;
    avatar: string;
    email: string;
    firstName: string;
    lastName: string;
    dob: string;
    city: string
}

export interface AuthResponse {
    token: string;
    expiryTime: string | null;
}

export interface ApiResponse<T> {
    code: number;
    result?: T;
    message?: string;
    errors?: Record<string, string[]>;
    timestamp?: string;
}

export const authApi = {
    register: async (data: RegisterRequest): Promise<ApiResponse<UserResponse>> => {
        const response = await httpClient.post<ApiResponse<UserResponse>>(API.AUTH.REGISTER, data);
        return response.data;
    },

    login: async (data: LoginRequest): Promise<ApiResponse<AuthResponse>> => {
        const response = await httpClient.post<ApiResponse<AuthResponse>>(API.AUTH.LOGIN, data);
        return response.data;
    },

    verifyEmail: async (token: string): Promise<ApiResponse<UserResponse>> => {
        const response = await httpClient.get<ApiResponse<UserResponse>>(`${API.AUTH.VERIFY_EMAIL}?token=${token}`);
        return response.data;
    },

    refreshToken: async (data: RefreshRequest): Promise<ApiResponse<AuthResponse>> => {
        const response = await httpClient.post<ApiResponse<AuthResponse>>(API.AUTH.REFRESH, data);
        return response.data;
    },

    logout: async (token: string, data?: LogoutRequest): Promise<ApiResponse<void>> => {
        const response = await httpClient.post<ApiResponse<void>>(API.AUTH.LOGOUT, data || { token });
        return response.data;
    },

    getCurrentProfile: async (_token: string): Promise<ApiResponse<ProfileResponse>> => {
        void _token;
        const response = await httpClient.get<ApiResponse<ProfileResponse>>(API.PROFILE.MY_INFO);
        return response.data;
    },

    getCurrentUser: async (_token: string): Promise<ApiResponse<UserResponse>> => {
        void _token;
        const response = await httpClient.get<ApiResponse<UserResponse>>(API.PROFILE.MY_INFO);
        return response.data;
    },

    updateProfile: async (
        _token: string,
        data: UpdateProfileRequest
    ): Promise<ApiResponse<UserResponse>> => {
        const response = await httpClient.put<ApiResponse<UserResponse>>(API.AUTH.ME, data);
        return response.data;
    },

    changePassword: async (
        _token: string,
        data: ChangePasswordRequest
    ): Promise<ApiResponse<void>> => {
        const response = await httpClient.post<ApiResponse<void>>(API.AUTH.CHANGE_PASSWORD, data);
        return response.data;
    },

    requestPasswordReset: async (data: PasswordResetRequest): Promise<ApiResponse<void>> => {
        const response = await httpClient.post<ApiResponse<void>>(API.AUTH.PASSWORD_RESET_REQUEST, data);
        return response.data;
    },

    confirmPasswordReset: async (data: PasswordResetConfirmRequest): Promise<ApiResponse<void>> => {
        const response = await httpClient.post<ApiResponse<void>>(API.AUTH.PASSWORD_RESET_CONFIRM, data);
        return response.data;
    },

    checkPermission: async (_token: string, permission: string): Promise<ApiResponse<{ hasPermission: boolean }>> => {
        const response = await httpClient.get<ApiResponse<{ hasPermission: boolean }>>(
            `${API.AUTH.HAS_PERMISSION}?permission=${permission}`
        );
        return response.data;
    },
};

export const getAccessToken = (): string | null => {
    const authData = localStorage.getItem("authData");
    if (!authData) return null;
    try {
        const parsed = JSON.parse(authData);
        return parsed.token || null;
    } catch {
        return null;
    }
};

export const saveAuthData = (authResponse: AuthResponse) => {
    localStorage.setItem("authData", JSON.stringify(authResponse));
}

export const clearAuthData = () => {
    localStorage.removeItem("authData");
    localStorage.removeItem("currentUser");
};
