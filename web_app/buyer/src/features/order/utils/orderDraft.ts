import type { OrderDraft } from "../types";

const ORDER_DRAFT_KEY = "orderDraft";

export const saveOrderDraft = (draft: OrderDraft) => {
  sessionStorage.setItem(ORDER_DRAFT_KEY, JSON.stringify(draft));
};

export const getOrderDraft = (): OrderDraft | null => {
  const raw = sessionStorage.getItem(ORDER_DRAFT_KEY);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as OrderDraft;
  } catch {
    sessionStorage.removeItem(ORDER_DRAFT_KEY);
    return null;
  }
};

export const clearOrderDraft = () => {
  sessionStorage.removeItem(ORDER_DRAFT_KEY);
};
