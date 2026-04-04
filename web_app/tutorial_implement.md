
httpClient file:
import axios from "axios";
import { CONFIG } from "./configuration";

const httpClient = axios.create({
baseURL: CONFIG.API_GATEWAY,
timeout: 30000,
headers: {
"Content-Type": "application/json",
},
});

export default httpClient;


configuration file:
export const CONFIG = {
API_GATEWAY: "http://localhost:8888/api/v1",
};

export const API = {
LOGIN: "/identity/auth/token",
MY_INFO: "/profile/users/my-profile",
USER_PROFILE: "/profile/users",