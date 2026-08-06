export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: "Chờ xử lý",
  CREATED: "Mới tạo",
  CONFIRMED: "Đã xác nhận",
  PROCESSING: "Đang xử lý",
  SHIPPING: "Đang giao",
  COMPLETED: "Hoàn thành",
  CANCELLED: "Đã hủy",
  REFUNDED: "Đã hoàn tiền",
  REJECTED: "Từ chối",
};

export const getOrderStatusLabel = (status: string, t?: TFunction) =>
  t ? t(`orderStatus.${status}`, { defaultValue: ORDER_STATUS_LABELS[status] ?? status }) : ORDER_STATUS_LABELS[status] ?? status;
import type { TFunction } from "i18next";
