import { api } from "@/lib/api";
import type {
  ApiResponse,
  DashboardAuctionActivity,
  Invoice,
  PickupAppointment,
  PickupRequest,
  PickupSchedule,
  PickupSlot,
  UpdateProfilePayload,
  UserProfile,
  WishlistItem,
} from "../types";

export async function getMyProfile() {
  const response = await api.get<ApiResponse<UserProfile>>("/users/me");
  return response.data.data;
}

export async function updateMyProfile(payload: UpdateProfilePayload) {
  const formData = new FormData();

  Object.entries(payload).forEach(([key, value]) => {
    if (value == null || value === "") return;
    if (key === "image" && value instanceof File) {
      formData.append("image", value);
      return;
    }

    if (typeof value === "string") {
      formData.append(key, value);
    }
  });

  const response = await api.patch<ApiResponse<UserProfile>>("/users/me", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data.data;
}

export async function getMyInvoices() {
  const response = await api.get<ApiResponse<Invoice[]>>("/invoices/me");
  return response.data.data;
}

export async function getMyDashboardAuctionActivity() {
  const response = await api.get<ApiResponse<DashboardAuctionActivity>>("/bid/me/dashboard");
  return response.data.data;
}

export async function getMyPickupAppointments() {
  const response = await api.get<ApiResponse<PickupAppointment[]>>("/pickups/me");
  return response.data.data;
}

export async function getMyPickupRequests() {
  const response = await api.get<ApiResponse<PickupRequest[]>>(
    "/pickup-schedules/my-requests",
  );
  return response.data.data;
}

export async function getMyReadyInvoices() {
  const response = await api.get<ApiResponse<Invoice[]>>("/pickups/ready-invoices");
  return response.data.data;
}

export async function getAvailablePickupSlots() {
  const response = await api.get<ApiResponse<PickupSlot[]>>("/pickups/slots");
  return response.data.data;
}

export async function getPickupSchedule(auctionId: string) {
  const response = await api.get<ApiResponse<PickupSchedule>>(
    `/pickup-schedules/${auctionId}`,
  );
  return response.data.data;
}

export type PickupOptions = {
  regularDates: string[];
  lateDates: string[];
  deadline: string;
  times: Record<string, string[]>;
};

export async function getPickupOptions(target: { auctionId: string } | { orderId: string }) {
  const response = await api.get<ApiResponse<PickupOptions>>(
    "/pickup-schedules/options",
    { params: target },
  );
  return response.data.data;
}

export type PickupFeePreview = {
  applies: boolean;
  feePercent: number;
  feeAmount: number;
  carriedForward: boolean;
};

export async function getPickupFeePreview(params: {
  auctionId: string;
  productId?: string;
  pickupDate: string;
}) {
  const response = await api.get<ApiResponse<PickupFeePreview>>(
    "/pickup-schedules/fee-preview",
    { params },
  );
  return response.data.data;
}

export async function createPickupScheduleRequest(payload: {
  userId: string;
  auctionId?: string;
  orderId?: string;
  productId?: string;
  pickupDate: string;
  pickupTime: string;
}) {
  const response = await api.post<ApiResponse<PickupRequest>>(
    "/pickup-schedules",
    payload,
  );
  return response.data.data;
}

export async function getMyWishlist() {
  const response = await api.get<ApiResponse<WishlistItem[]>>("/carts/wishlist");
  return response.data.data;
}

export async function addToWishlist(productId: string) {
  const response = await api.post<ApiResponse<unknown>>("/carts", {
    productId,
    type: "wishlist",
  });
  return response.data;
}

export async function removeWishlistItem(wishlistItemId: string) {
  await api.delete<ApiResponse<null>>(`/carts/${wishlistItemId}`);
}

export async function moveWishlistItemToCart(item: WishlistItem) {
  await api.post<ApiResponse<unknown>>("/carts", {
    productId: item.productId._id,
    type: "cart",
    quantity: 1,
  });
  await api.delete<ApiResponse<null>>(`/carts/${item._id}`);
}

export async function schedulePickup(payload: {
  slotId: string;
  invoiceIds: string[];
}) {
  const response = await api.post<ApiResponse<PickupAppointment>>("/pickups", payload);
  return response.data.data;
}
