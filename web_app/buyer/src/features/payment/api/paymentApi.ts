import httpClient from "../../../configurations/httpClient";
import type { ApiResponse } from "../../order/types";
import { API } from "../../../configurations/configuration";

export const paymentApi = {
  confirmVnpayReturn: async (
    paymentId: string,
    params: Record<string, string>
  ): Promise<void> => {
    const response = await httpClient.get<ApiResponse<unknown>>(
      `${API.PAYMENT.BASE}/payments/vnpay/return/${paymentId}`,
      { params }
    );

    if (response.data.code !== 1000) {
      throw new Error(response.data.message || "Failed to confirm VNPAY payment");
    }
  },
};
