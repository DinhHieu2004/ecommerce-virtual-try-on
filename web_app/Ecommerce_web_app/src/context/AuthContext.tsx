import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { authApi, getAccessToken } from "../features/auth/api/authApi";
import type { ProfileResponse } from "../features/auth/api/authApi";

interface AuthContextType {
    profile: ProfileResponse | null;
    loading: boolean;
    login: (token: string) => Promise<void>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {

    const [profile, setProfile] = useState<ProfileResponse | null>(null);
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
                const res = await authApi.getCurrentProfile(token);

                if (res.result) {
                    setProfile(res.result);
                } else {
                    console.error("Failed to get profile:", res.message);
                    localStorage.removeItem("authData");
                }

            } catch (error) {
                console.error("Profile fetch error:", error);
                localStorage.removeItem("authData");
            }

            setLoading(false);
        };

        initAuth();

    }, []);

    // login
    const login = async (token: string) => {
        try {
            const res = await authApi.getCurrentProfile(token);

            if (res.result) {
                setProfile(res.result);
            } else {
                console.error("Failed to get profile after login:", res.message);
                throw new Error(res.message || "Failed to get profile");
            }
        } catch (error) {
            console.error("Login profile fetch error:", error);
            localStorage.removeItem("authData");
            throw error;
        }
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
        localStorage.removeItem("authData");
        localStorage.removeItem("currentUser");
        setProfile(null);
    };

    return (
        <AuthContext.Provider value={{ profile, loading, login, logout }}>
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