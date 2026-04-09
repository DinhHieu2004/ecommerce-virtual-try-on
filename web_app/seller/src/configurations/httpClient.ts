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
    const authData = localStorage.getItem("authData");
    console.log("[httpClient] authData from storage:", authData);

    if (authData) {
      try {
        const parsed = JSON.parse(authData);
        console.log("[httpClient] parsed authData:", parsed);
        if (parsed?.token) {
          config.headers.Authorization = `Bearer ${parsed.token}`;
          console.log("[httpClient] Authorization header set:", config.headers.Authorization);
        }
      } catch (e) {
        console.error("[httpClient] Failed to parse authData:", e);
        localStorage.removeItem("authData");
      }
    } else {
      console.log("[httpClient] No authData in storage");
    }

    console.log("[httpClient] Full request config:", {
      method: config.method,
      url: config.url,
      headers: config.headers,
    });

    return config;
  },
  (error) => Promise.reject(error)
);

httpClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 403) {
      console.error("[httpClient] 403 Forbidden Error:", {
        url: error.config?.url,
        method: error.config?.method,
        headers: error.config?.headers,
        status: error.response?.status,
        data: error.response?.data,
      });
    }
    return Promise.reject(error);
  }
);

export default httpClient;
