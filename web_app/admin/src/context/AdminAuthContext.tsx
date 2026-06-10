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

const hasAdminRole = (user: UserResponse) =>
  user.roles?.some((role) => role.name === "ADMIN") ?? false;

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

      if (!currentUser || !hasAdminRole(currentUser)) {
        clearAuthData();
        setToken(null);
        setUser(null);
        setBootstrapError("Tài khoản không có quyền ADMIN.");
        return;
      }

      setUser(currentUser);
      setToken(currentToken);
    } catch (error) {
      clearAuthData();
      setToken(null);
      setUser(null);
      setBootstrapError(error instanceof Error ? error.message : "Không thể xác thực tài khoản admin.");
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

  const login = useCallback(async (request: LoginRequest) => {
    setBootstrapError(null);
    try {
      const response = await authApi.login(request);

      if (response.code !== 1000 || !response.result?.token) {
        throw new Error(response.message || "Đăng nhập thất bại.");
      }

      saveAuthData(response.result);
      setToken(response.result.token);

      const userResponse = await authApi.getCurrentUser();
      const currentUser = userResponse.result;

      if (!currentUser || !hasAdminRole(currentUser)) {
        throw new Error("Tài khoản không có quyền ADMIN.");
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
