import axios from "axios";
import { CONFIG } from "./configuration";

const httpClient = axios.create({
  baseURL: CONFIG.API_GATEWAY,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

httpClient.interceptors.request.use(
  (config) => {
    const authData = localStorage.getItem("adminAuthData");
    config.headers = config.headers ?? {};

    if (authData) {
      try {
        const parsed = JSON.parse(authData) as { token?: string };
        if (parsed?.token) {
          if ("set" in config.headers && typeof config.headers.set === "function") {
            config.headers.set("Authorization", `Bearer ${parsed.token}`);
          } else {
            (config.headers as Record<string, string>).Authorization = `Bearer ${parsed.token}`;
          }
        }
      } catch {
        localStorage.removeItem("adminAuthData");
      }
    }

    return config;
  },
  (error) => Promise.reject(error),
);

httpClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      const data = error.response?.data as { message?: string } | undefined;
      const fallbackMessage =
        status === 401
          ? "Phien dang nhap da het han. Vui long dang nhap lai."
          : status === 403
            ? "Ban khong co quyen thuc hien thao tac nay."
            : "Khong the ket noi den may chu.";

      if (status === 401) {
        localStorage.removeItem("adminAuthData");
      }

      return Promise.reject(new Error(data?.message || fallbackMessage));
    }

    return Promise.reject(error);
  },
);

export default httpClient;
