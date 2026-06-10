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

export default httpClient;
