import { api } from "@/lib/api";
import type { ApiResponse } from "@/features/dashboard/types";
import type { CheckoutPreview, CheckoutSessionResponse, SalesOrder } from "../types";

export async function createCartCheckoutSession() {
  const response = await api.post<ApiResponse<CheckoutSessionResponse>>("/orders/checkout");
  return response.data.data;
}

export async function getCheckoutPreview() {
  const response = await api.get<ApiResponse<CheckoutPreview>>("/orders/checkout-preview");
  return response.data.data;
}

// Customer left Stripe Checkout: release the items held for them right away.
export async function cancelCheckoutSession(sessionId: string) {
  const response = await api.post<ApiResponse<{ status: string }>>("/orders/cancel", {
    session_id: sessionId,
  });
  return response.data.data;
}

export async function getMySalesOrders() {
  const response = await api.get<ApiResponse<SalesOrder[]>>("/orders/me");
  return response.data.data;
}

export type VerifyOrderSessionResult = {
  status: "pending" | "paid" | "failed" | "cancelled" | "refunded";
  orderNumber: string;
  alreadyProcessed?: boolean;
};

// Asks the backend to confirm the Checkout Session directly with Stripe, so the order is
// finalized even if the Stripe webhook is late or not reaching the server.
export async function verifyOrderSession(sessionId: string) {
  const response = await api.get<ApiResponse<VerifyOrderSessionResult>>("/orders/verify-session", {
    params: { session_id: sessionId },
  });
  return response.data.data;
}
