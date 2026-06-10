export interface ComplaintResponse {
  complaintId: string;
  orderId: string;
  orderItemId?: string | null;
  productId?: string | null;
  shopId?: string | null;
  requesterId: string;
  subject: string;
  reason: string;
  details?: string | null;
  evidenceUrls: string[];
  status: "OPEN" | "INVESTIGATING" | "RESOLVED" | "REJECTED";
  resolutionNote?: string | null;
  refundRequested: boolean;
  refundCompleted: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
  investigatedAt?: string | null;
  resolvedAt?: string | null;
  rejectedAt?: string | null;
}

export interface ComplaintStatusUpdateRequest {
  status: "OPEN" | "INVESTIGATING" | "RESOLVED" | "REJECTED";
  note?: string | null;
  refundCompleted?: boolean;
}

export interface ApiResponse<T> {
  code?: number;
  result?: T;
  message?: string;
}
