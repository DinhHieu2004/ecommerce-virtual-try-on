import httpClient from "../../../configurations/httpClient";
import { API } from "../../../configurations/configuration";
import type {
  ApiResponse,
  OrderStatus,
  PageResponse,
  SellerOrderDetail,
  SellerOrderSummary,
  ReturnRequestResponse,
  ReturnRequestReviewRequest,
  UpdateOrderStatusRequest,
} from "../types";

export async function getSellerOrders(params: {
  status?: string;
  page?: number;
  size?: number;
} = {}): Promise<PageResponse<SellerOrderSummary>> {
  const { status, page = 1, size = 10 } = params;
  const url = status ? API.ORDER.BY_STATUS(status) : API.ORDER.BASE;
  const response = await httpClient.get<ApiResponse<PageResponse<SellerOrderSummary>>>(
    `${url}?page=${page}&size=${size}`,
  );

  if (!response.data.result) {
    throw new Error(response.data.message || "Khong the tai danh sach don hang.");
  }

  return response.data.result;
}

export async function getSellerOrderDetail(orderId: string): Promise<SellerOrderDetail> {
  const response = await httpClient.get<ApiResponse<SellerOrderDetail>>(API.ORDER.DETAIL(orderId));

  if (!response.data.result) {
    throw new Error(response.data.message || "Khong the tai chi tiet don hang.");
  }

  return response.data.result;
}

export async function updateSellerOrderStatus(
  orderId: string,
  status: OrderStatus,
): Promise<SellerOrderDetail> {
  const requestBody: UpdateOrderStatusRequest = { status };
  const response = await httpClient.patch<ApiResponse<SellerOrderDetail>>(
    API.ORDER.UPDATE_STATUS(orderId),
    requestBody,
  );

  if (!response.data.result) {
    throw new Error(response.data.message || "Khong the cap nhat trang thai don hang.");
  }

  return response.data.result;
}

export async function deleteSellerOrder(orderId: string): Promise<void> {
  await httpClient.delete<ApiResponse<void>>(API.ORDER.DELETE(orderId));
}

export async function getSellerReturnRequests(params: {
  status?: string;
} = {}): Promise<ReturnRequestResponse[]> {
  const { status } = params;
  const baseUrl = `${API.ORDER.RETURNS}/seller`;

  const url = status 
    ? `${baseUrl}?status=${encodeURIComponent(status)}` 
    : baseUrl;
  const response = await httpClient.get<ApiResponse<ReturnRequestResponse[]>>(url);

  if (!response.data.result) {
    throw new Error(response.data.message || "Khong the tai danh sach hoan tien.");
  }

  return response.data.result;
}

export async function getSellerReturnRequestDetail(returnRequestId: string): Promise<ReturnRequestResponse> {
  const response = await httpClient.get<ApiResponse<ReturnRequestResponse>>(
    `${API.ORDER.RETURNS}/${returnRequestId}`,
  );

  if (!response.data.result) {
    throw new Error(response.data.message || "Khong the tai chi tiet hoan tien.");
  }

  return response.data.result;
}

export async function reviewSellerReturnRequest(
  returnRequestId: string,
  request: ReturnRequestReviewRequest,
): Promise<ReturnRequestResponse> {
  const response = await httpClient.patch<ApiResponse<ReturnRequestResponse>>(
    `${API.ORDER.RETURNS}/${returnRequestId}/seller/review`,
    request,
  );

  if (!response.data.result) {
    throw new Error(response.data.message || "Khong the cap nhat yeu cau hoan tien.");
  }

  return response.data.result;
}

export async function confirmSellerReturnReceived(
  returnRequestId: string,
  note?: string,
): Promise<ReturnRequestResponse> {
  const response = await httpClient.patch<ApiResponse<ReturnRequestResponse>>(
    `${API.ORDER.RETURNS}/${returnRequestId}/seller/received${note ? `?note=${encodeURIComponent(note)}` : ""}`,
  );

  if (!response.data.result) {
    throw new Error(response.data.message || "Khong the xac nhan da nhan hang.");
  }

  return response.data.result;
}
