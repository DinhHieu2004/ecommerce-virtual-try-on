import type { UserResponse } from "./api";

export const PERMISSIONS = {
  ADMIN_ACCESS: "ADMIN_ACCESS",
  DASHBOARD_VIEW: "DASHBOARD_VIEW",
  PRODUCT_VIEW: "PRODUCT_VIEW",
  ORDER_VIEW: "ORDER_VIEW",
  USER_VIEW: "USER_VIEW",
  SHOP_VIEW: "SHOP_VIEW",
  PROMOTION_VIEW: "PROMOTION_VIEW",
  NOTIFICATION_VIEW: "NOTIFICATION_VIEW",
  REVIEW_VIEW: "REVIEW_VIEW",
  COMPLAINT_VIEW: "COMPLAINT_VIEW",
  ROLE_VIEW: "ROLE_VIEW",
  ROLE_CREATE: "ROLE_CREATE",
  ROLE_DELETE: "ROLE_DELETE",
  ROLE_ASSIGN: "ROLE_ASSIGN",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

const FULL_ACCESS_ROLES = new Set(["ADMIN", "SUPER_ADMIN"]);

const ROLE_PERMISSION_FALLBACK: Record<string, string[]> = {
  PRODUCT_ADMIN: [
    PERMISSIONS.ADMIN_ACCESS,
    PERMISSIONS.PRODUCT_VIEW,
  ],
  ORDER_ADMIN: [
    PERMISSIONS.ADMIN_ACCESS,
    PERMISSIONS.ORDER_VIEW,
  ],
  USER_ADMIN: [
    PERMISSIONS.ADMIN_ACCESS,
    PERMISSIONS.USER_VIEW,
    PERMISSIONS.ROLE_VIEW,
    PERMISSIONS.ROLE_ASSIGN,
  ],
  SHOP_ADMIN: [
    PERMISSIONS.ADMIN_ACCESS,
    PERMISSIONS.SHOP_VIEW,
  ],
  SUPPORT_ADMIN: [
    PERMISSIONS.ADMIN_ACCESS,
    PERMISSIONS.COMPLAINT_VIEW,
  ],
  MARKETING_ADMIN: [
    PERMISSIONS.ADMIN_ACCESS,
    PERMISSIONS.PROMOTION_VIEW,
    PERMISSIONS.NOTIFICATION_VIEW,
  ],
};

export const getUserPermissions = (user: UserResponse | null): Set<string> => {
  if (!user) return new Set();
  const permissions = new Set(user.permissions ?? []);

  user.roles?.forEach((role) => {
    role.permissions?.forEach((permission) => permissions.add(permission.name));
    ROLE_PERMISSION_FALLBACK[role.name]?.forEach((permission) => permissions.add(permission));
  });

  return permissions;
};

export const hasFullAccessRole = (user: UserResponse | null): boolean =>
  user?.roles?.some((role) => FULL_ACCESS_ROLES.has(role.name)) ?? false;

export const hasPermission = (user: UserResponse | null, permission: string): boolean =>
  hasFullAccessRole(user) || getUserPermissions(user).has(permission);

export const hasAnyPermission = (user: UserResponse | null, permissions: string[]): boolean =>
  hasFullAccessRole(user) || permissions.some((permission) => getUserPermissions(user).has(permission));

export const canAccessAdmin = (user: UserResponse | null): boolean =>
  hasFullAccessRole(user) || hasPermission(user, PERMISSIONS.ADMIN_ACCESS);
