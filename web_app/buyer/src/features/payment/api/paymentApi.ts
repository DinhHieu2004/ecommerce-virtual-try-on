import httpClient from "../../../configurations/httpClient";
import type { ApiResponse } from "../../order/types";
import { API } from "../../../configurations/configuration";

export interface VnpayReturnResult {
  paymentId: string;
  orderId: string;
  paymentStatus: string;
  amount: number;
}

export const paymentApi = {
  confirmVnpayReturn: async (
    paymentId: string,
    params: Record<string, string>
  ): Promise<VnpayReturnResult> => {
    const response = await httpClient.get<ApiResponse<VnpayReturnResult>>(
      `${API.PAYMENT.BASE}/payments/vnpay/return/${paymentId}`,
      { params }
    );

    if (response.data.code !== 1000 || !response.data.result) {
      throw new Error(response.data.message || "Failed to confirm VNPAY payment");
    }

    return response.data.result;
  },
};
