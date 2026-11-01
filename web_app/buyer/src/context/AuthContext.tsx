import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { authApi, clearAuthData, getAccessToken } from "../features/auth/api/authApi";
import type { ProfileResponse } from "../features/auth/api/authApi";

interface AuthContextType {
    profile: ProfileResponse | null;
    isAuthenticated: boolean;
    loading: boolean;
    login: (token: string) => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {

    const [profile, setProfile] = useState<ProfileResponse | null>(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [loading, setLoading] = useState(true);

    // chạy khi app load
    useEffect(() => {

        const initAuth = async () => {

            const token = getAccessToken();

            if (!token) {
                setLoading(false);
                return;
            }

            try {
                const response = await authApi.getCurrentUser(token);
                if (response.code !== 1000 || !response.result) {
                    throw new Error(response.message || "Invalid session");
                }

                setIsAuthenticated(true);
                setProfile(null);
            } catch {
                clearAuthData();
                setIsAuthenticated(false);
                setProfile(null);
            } finally {
                setLoading(false);
            }
        };

        initAuth();

    }, []);

    // login
    const login = async (_token: string) => {
        setIsAuthenticated(true);
        setProfile(null);
    };

    // logout
    const logout = async () => {
        const token = getAccessToken();
        if (token) {
            try {
                await authApi.logout(token);
            } catch (error) {
                console.error("Logout error:", error);
            }
        }
        clearAuthData();
        setProfile(null);
        setIsAuthenticated(false);
    };

    return (
        <AuthContext.Provider value={{ profile, isAuthenticated, loading, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {

    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider");
    }

    return context;
};
