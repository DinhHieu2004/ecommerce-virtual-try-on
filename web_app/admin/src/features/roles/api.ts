import httpClient from "../../configurations/httpClient";
import { API } from "../../configurations/configuration";
import type { ApiResponse, PermissionResponse, RoleResponse } from "../auth/api";

export interface RoleRequest {
  name: string;
  description?: string;
  permissions: string[];
}

export const roleApi = {
  getRoles: async (): Promise<RoleResponse[]> => {
    const response = await httpClient.get<ApiResponse<RoleResponse[]>>(API.ROLE.BASE);
    return response.data.result ?? [];
  },

  createRole: async (request: RoleRequest): Promise<RoleResponse> => {
    const response = await httpClient.post<ApiResponse<RoleResponse>>(API.ROLE.BASE, request);
    if (!response.data.result) throw new Error(response.data.message || "Unable to create role.");
    return response.data.result;
  },

  deleteRole: async (role: string): Promise<void> => {
    await httpClient.delete<ApiResponse<void>>(`${API.ROLE.BASE}/${encodeURIComponent(role)}`);
  },
};

export const permissionApi = {
  getPermissions: async (): Promise<PermissionResponse[]> => {
    const response = await httpClient.get<ApiResponse<PermissionResponse[]>>(API.PERMISSION.BASE);
    return response.data.result ?? [];
  },
};
