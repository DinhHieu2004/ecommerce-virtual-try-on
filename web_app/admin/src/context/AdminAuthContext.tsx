import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import { authApi, clearAuthData, getStoredToken, saveAuthData, type LoginRequest, type UserResponse } from "../features/auth/api";
import { canAccessAdmin } from "../features/auth/permissions";

type AdminAuthContextValue = {
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  bootstrapError: string | null;
  user: UserResponse | null;
  login: (request: LoginRequest) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
};

const AdminAuthContext = createContext<AdminAuthContextValue | undefined>(undefined);

export function AdminAuthProvider({ children }: PropsWithChildren) {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<UserResponse | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState<boolean>(() => !!getStoredToken());
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);

  const refreshUser = useCallback(async () => {
    const currentToken = getStoredToken();
    if (!currentToken) {
      setToken(null);
      setUser(null);
      setBootstrapError(null);
      setIsBootstrapping(false);
      return;
    }

    setIsBootstrapping(true);
    setBootstrapError(null);

    try {
      const response = await authApi.getCurrentUser();
      const currentUser = response.result;

      if (!currentUser || !canAccessAdmin(currentUser)) {
        clearAuthData();
        setToken(null);
        setUser(null);
        setBootstrapError("Tai khoan khong co quyen truy cap admin.");
        return;
      }

      setUser(currentUser);
      setToken(currentToken);
    } catch (error) {
      clearAuthData();
      setToken(null);
      setUser(null);
      setBootstrapError(error instanceof Error ? error.message : "Khong the xac thuc tai khoan admin.");
    } finally {
      setIsBootstrapping(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      void refreshUser();
    } else {
      setIsBootstrapping(false);
    }
  }, [token, refreshUser]);

  useEffect(() => {
    const handleExpiredSession = () => {
      setToken(null);
      setUser(null);
      setBootstrapError(null);
      setIsBootstrapping(false);
    };

    window.addEventListener("admin-auth-expired", handleExpiredSession);
    return () => window.removeEventListener("admin-auth-expired", handleExpiredSession);
  }, []);

  const login = useCallback(async (request: LoginRequest) => {
    setBootstrapError(null);
    try {
      const response = await authApi.login(request);

      if (response.code !== 1000 || !response.result?.token) {
        throw new Error(response.message || "Dang nhap that bai.");
      }

      saveAuthData(response.result);
      setToken(response.result.token);

      const userResponse = await authApi.getCurrentUser();
      const currentUser = userResponse.result;

      if (!currentUser || !canAccessAdmin(currentUser)) {
        throw new Error("Tai khoan khong co quyen truy cap admin.");
      }

      setUser(currentUser);
    } catch (error) {
      clearAuthData();
      setToken(null);
      setUser(null);
      throw error;
    }
  }, []);

  const logout = useCallback(() => {
    clearAuthData();
    setToken(null);
    setUser(null);
    setBootstrapError(null);
    setIsBootstrapping(false);
  }, []);

  const value = useMemo(
    () => ({
      isAuthenticated: !!token && !!user,
      isBootstrapping,
      bootstrapError,
      user,
      login,
      logout,
      refreshUser,
    }),
    [bootstrapError, isBootstrapping, login, logout, refreshUser, token, user],
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);

  if (!context) {
    throw new Error("useAdminAuth must be used within AdminAuthProvider");
  }

  return context;
}
