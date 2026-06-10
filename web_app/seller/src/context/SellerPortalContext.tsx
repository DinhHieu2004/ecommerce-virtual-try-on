import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import {
  clearAuthData,
  getStoredToken,
  login as loginRequest,
  saveAuthData,
  type LoginRequest,
} from "../features/auth/api";
import {
  createShop as createShopRequest,
  deleteShop as deleteShopRequest,
  getMyShop,
  updateShop as updateShopRequest,
  updateShopAvatar as updateShopAvatarRequest,
} from "../features/shop/api";
import type { CreateShopRequest, Shop, UpdateShopRequest } from "../features/shop/types";

type SellerPortalContextValue = {
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  bootstrapError: string | null;
  token: string | null;
  shop: Shop | null;
  login: (request: LoginRequest) => Promise<void>;
  logout: () => void;
  refreshShop: () => Promise<void>;
  createShop: (request: CreateShopRequest) => Promise<Shop>;
  updateShop: (request: UpdateShopRequest) => Promise<Shop>;
  updateShopAvatar: (file: File) => Promise<Shop>;
  deleteShop: () => Promise<void>;
};

const SellerPortalContext = createContext<SellerPortalContextValue | undefined>(undefined);

export function SellerPortalProvider({ children }: PropsWithChildren) {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [shop, setShop] = useState<Shop | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState<boolean>(() => !!getStoredToken());
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);

  const refreshShop = useCallback(async () => {
    const currentToken = getStoredToken();
    if (!currentToken) {
      setShop(null);
      setToken(null);
      setIsBootstrapping(false);
      return;
    }

    setIsBootstrapping(true);
    setBootstrapError(null);

    try {
      const currentShop = await getMyShop();
      setShop(currentShop);
      setToken(currentToken);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Khong the kiem tra thong tin shop.";
      setBootstrapError(message);
    } finally {
      setIsBootstrapping(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      void refreshShop();
    } else {
      setIsBootstrapping(false);
    }
  }, [token, refreshShop]);

  const login = useCallback(async (request: LoginRequest) => {
    setBootstrapError(null);
    const authResponse = await loginRequest(request);
    saveAuthData(authResponse);
    setToken(authResponse.token);
  }, []);

  const logout = useCallback(() => {
    clearAuthData();
    setToken(null);
    setShop(null);
    setBootstrapError(null);
    setIsBootstrapping(false);
  }, []);

  const createShop = useCallback(async (request: CreateShopRequest) => {
    const currentToken = getStoredToken();
    if (!currentToken) {
      throw new Error("Phien dang nhap da het han.");
    }

    const createdShop = await createShopRequest(request);
    setShop(createdShop);
    return createdShop;
  }, []);

  const updateShop = useCallback(async (request: UpdateShopRequest) => {
    const updatedShop = await updateShopRequest(request);
    setShop(updatedShop);
    return updatedShop;
  }, []);

  const updateShopAvatar = useCallback(async (file: File) => {
    const updatedShop = await updateShopAvatarRequest(file);
    setShop(updatedShop);
    return updatedShop;
  }, []);

  const deleteShop = useCallback(async () => {
    await deleteShopRequest();
    setShop(null);
  }, []);

  const value = useMemo(
    () => ({
      isAuthenticated: !!token,
      isBootstrapping,
      bootstrapError,
      token,
      shop,
      login,
      logout,
      refreshShop,
      createShop,
      updateShop,
      updateShopAvatar,
      deleteShop,
    }),
    [
      bootstrapError,
      createShop,
      deleteShop,
      isBootstrapping,
      login,
      logout,
      refreshShop,
      shop,
      token,
      updateShop,
      updateShopAvatar,
    ],
  );

  return <SellerPortalContext.Provider value={value}>{children}</SellerPortalContext.Provider>;
}

export function useSellerPortal() {
  const context = useContext(SellerPortalContext);
  if (!context) {
    throw new Error("useSellerPortal must be used within SellerPortalProvider");
  }

  return context;
}
