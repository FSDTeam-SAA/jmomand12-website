export type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPage: number;
  };
};

export type UserProfile = {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  street?: string;
  location?: string;
  postalCode?: string;
  dateOfBirth?: string;
  image?: {
    public_id?: string;
    url?: string;
  };
  role: string;
  hasDefaultPaymentMethod?: boolean;
  defaultPaymentMethodId?: string;
  isVerified?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type ProductImage = {
  public_id: string;
  url: string;
};

export type ProductSummary = {
  _id: string;
  inventoryId: string;
  title: string;
  description?: string;
  category: string;
  condition?: string;
  type?: string;
  images?: ProductImage[];
  inventoryStatus?: string;
};

export type AuctionSummary = {
  _id: string;
  title?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
};

export type Invoice = {
  _id: string;
  invoiceNumber: string;
  inventoryId: string;
  amount: number;
  subtotal?: number;
  buyerPremiumRate?: number;
  buyerPremiumAmount?: number;
  salesTaxAmount?: number;
  creditCardFeeRate?: number;
  creditCardFeeAmount?: number;
  totalAmount?: number;
  status: "payment_pending" | "paid" | "payment_failed" | "void";
  pickupCode: string;
  pickupQrDataUrl?: string;
  pickedUpAt?: string;
  pickupAppointment?: { date: string; time: string; status: string };
  paymentFailureReason?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
  product?: ProductSummary;
  auction?: AuctionSummary;
};

export type PickupSlot = {
  _id: string;
  startsAt: string;
  endsAt: string;
  maxCustomers: number;
  maxItems: number;
  bookedCustomers: number;
  bookedItems: number;
  isActive: boolean;
};

export type PickupSchedule = {
  startDate: string;
  endDate: string;
  dailyStartTime: string;
  dailyEndTime: string;
  durationInDays: number;
};

export type PickupAppointment = {
  _id: string;
  slot?: PickupSlot;
  invoices: Array<Invoice | string>;
  products: Array<ProductSummary | string>;
  pickupCode: string;
  status: "scheduled" | "picked_up" | "completed" | "cancelled";
  pickedUpAt?: string;
  completedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
};

export type PickupRequest = {
  _id: string;
  auctionId: AuctionSummary & {
    auctionId?: string;
  };
  auctionProductId: {
    _id: string;
    auctionId: string;
    productId?: Pick<ProductSummary, "_id" | "inventoryId" | "title">;
    pickupStatus?: string;
    paymentStatus?: string;
  };
  status: "requested" | "approved" | "rejected" | "scheduled" | "completed" | "cancelled";
  pickupDate: string;
  pickupTime: string;
  isAlternativeDate?: boolean;
  feeAmount?: number;
  feeStatus?: "none" | "proposed" | "due" | "collected" | "waived";
  createdAt: string;
  updatedAt: string;
};

export type DashboardOrder = {
  invoice: Invoice;
  appointment?: PickupAppointment;
  pickupRequest?: PickupRequest;
  pickedUp: boolean;
  pickupStatusLabel: string;
  pickupActionable: boolean;
};

export type DashboardAuctionSummary = {
  active: number;
  won: number;
  lost: number;
};

export type DashboardAuctionActiveItem = {
  auctionProductId: string;
  auctionId: string | null;
  auctionRef: string | null;
  productId: string | null;
  title: string;
  category: string;
  image: string | null;
  endsAt: string | null;
  totalBids: number;
  currentBid: number;
  yourBid: number;
  minimumNextBid: number;
  isLeading: boolean;
  outbidBy: number;
};

export type DashboardAuctionWonItem = {
  auctionProductId: string;
  auctionId: string | null;
  auctionRef: string | null;
  productId: string | null;
  title: string;
  category: string;
  image: string | null;
  winningBid: number;
  winningDate: string | null;
  paymentStatus: string | null;
  pickupStatus: string | null;
  invoiceId: string | null;
  invoiceNumber: string | null;
};

export type DashboardAuctionLostItem = {
  auctionProductId: string;
  auctionId: string | null;
  auctionRef: string | null;
  productId: string | null;
  title: string;
  category: string;
  image: string | null;
  yourFinalBid: number;
  winningBid: number;
  endedOn: string | null;
};

export type DashboardAuctionActivity = {
  summary: DashboardAuctionSummary;
  active: DashboardAuctionActiveItem[];
  won: DashboardAuctionWonItem[];
  lost: DashboardAuctionLostItem[];
};

export type WishlistItem = {
  _id: string;
  type: "wishlist";
  createdAt: string;
  updatedAt: string;
  productId: ProductSummary;
};

export type UpdateProfilePayload = {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  street?: string;
  location?: string;
  postalCode?: string;
  dateOfBirth?: string;
  image?: File | null;
};
