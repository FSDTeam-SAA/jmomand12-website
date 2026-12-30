import type { ProductSummary } from "@/features/dashboard/types";

export type CheckoutSessionResponse = {
  checkoutUrl: string | null;
};

export type SalesOrderItem = {
  product: ProductSummary | string;
  quantity: number;
  price: number;
};

// What checkout will charge for the current cart: item subtotal + sales tax = total.
export type CheckoutPreview = {
  subtotal: number;
  stateTaxRate: number;
  stateTaxState: string;
  stateTaxLabel: string;
  salesTaxAmount: number;
  totalAmount: number;
};

export type SalesOrder = {
  _id: string;
  orderNumber: string;
  customer: string;
  items: SalesOrderItem[];
  // Tax breakdown; absent on orders placed before sales tax was added
  subtotal?: number;
  salesTaxAmount?: number;
  stateTaxRate?: number;
  stateTaxLabel?: string;
  totalAmount: number;
  status: "pending" | "paid" | "failed" | "cancelled" | "refunded";
  stripeSessionId?: string;
  stripePaymentIntentId?: string;
  paidAt?: string;
  pickupCode: string;
  pickupQrDataUrl?: string;
  pickedUpAt?: string;
  pickupAppointment?: { date: string; time: string; status: string };
  // Last day to collect, 'YYYY-MM-DD'
  pickupDeadline?: string;
  createdAt?: string;
  updatedAt?: string;
};
