import { format, formatDistanceToNowStrict, isAfter, parseISO } from "date-fns";
import type {
  DashboardOrder,
  Invoice,
  PickupAppointment,
  PickupRequest,
  PickupSlot,
  UserProfile,
} from "./types";

export function formatMoney(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatCompactDate(value?: string | null) {
  if (!value) return "Not available";
  return format(parseISO(value), "MMM d, yyyy");
}

export function formatShortDate(value?: string) {
  if (!value) return "Not available";
  return format(parseISO(value), "MMM d, yyyy");
}

export function formatDateTime(value?: string) {
  if (!value) return "Not available";
  return format(parseISO(value), "MMM d, yyyy 'at' h:mm a");
}

// "14:30" shown as "2:30 PM"
export function formatPickupTime(time: string) {
  return format(parseISO(`2000-01-01T${time}`), "h:mm a");
}

export function formatSlotWindow(slot?: PickupSlot) {
  if (!slot) return "Pickup slot not scheduled";
  return `${format(parseISO(slot.startsAt), "MMM d, h:mm a")} - ${format(
    parseISO(slot.endsAt),
    "h:mm a",
  )}`;
}

export function getTimeUntil(value?: string) {
  if (!value) return "No deadline";

  try {
    const date = parseISO(value);
    if (!isAfter(date, new Date())) {
      return "Ended";
    }

    return formatDistanceToNowStrict(date, { addSuffix: true });
  } catch {
    return "No deadline";
  }
}

export function formatStatusLabel(value?: string | null) {
  if (!value) return "Not available";
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export function getProfileCompletion(profile?: UserProfile) {
  if (!profile) return 0;

  const fields = [
    profile.firstName,
    profile.lastName,
    profile.email,
    profile.phone,
    profile.street,
    profile.location,
    profile.postalCode,
    profile.dateOfBirth,
    profile.image?.url,
  ];
  const completed = fields.filter(Boolean).length;
  return Math.round((completed / fields.length) * 100);
}

export function mapOrders(
  invoices: Invoice[] | undefined,
  appointments: PickupAppointment[] | undefined,
  pickupRequests?: PickupRequest[],
): DashboardOrder[] {
  if (!invoices?.length) return [];

  const appointmentByInvoiceId = new Map<string, PickupAppointment>();
  const pickupRequestByAuctionId = new Map<string, PickupRequest>();
  const pickupRequestByProductId = new Map<string, PickupRequest>();

  appointments?.forEach((appointment) => {
    appointment.invoices.forEach((invoice) => {
      const invoiceId = typeof invoice === "string" ? invoice : invoice._id;
      appointmentByInvoiceId.set(invoiceId, appointment);
    });
  });

  pickupRequests?.forEach((request) => {
    if (request.auctionProductId.productId?._id) {
      pickupRequestByProductId.set(request.auctionProductId.productId._id, request);
    } else {
      pickupRequestByAuctionId.set(request.auctionId._id, request);
    }
  });

  return invoices.map((invoice) => {
    const appointment = appointmentByInvoiceId.get(invoice._id);
    // Match by product first: a winner can have several items in one auction, each
    // with its own pickup request. Fall back to the auction only for requests that
    // carry no product information.
    const pickupRequest =
      (invoice.product?._id ? pickupRequestByProductId.get(invoice.product._id) : undefined) ??
      (invoice.auction?._id ? pickupRequestByAuctionId.get(invoice.auction._id) : undefined);

    // The invoice carries its own request status, so pages that only load invoices
    // show the same status as the list.
    const requestStatus = pickupRequest?.status ?? invoice.pickupAppointment?.status;
    const pickedUp =
      Boolean(invoice.pickedUpAt) ||
      appointment?.status === "completed" ||
      requestStatus === "completed";

    let pickupStatusLabel = "Awaiting payment";
    if (invoice.status === "paid") pickupStatusLabel = "Ready for pickup";
    if (requestStatus === "requested") pickupStatusLabel = "Pickup pending";
    if (requestStatus === "approved") pickupStatusLabel = "Pickup confirmed";
    if (requestStatus === "rejected") pickupStatusLabel = "Pickup declined - please choose a new time";
    if (requestStatus === "scheduled") pickupStatusLabel = "Pickup scheduled";
    if (appointment?.status === "scheduled") pickupStatusLabel = "Pickup scheduled";
    if (appointment?.status === "cancelled") pickupStatusLabel = "Pickup cancelled";
    if (requestStatus === "cancelled") pickupStatusLabel = "Pickup cancelled";

    // Staff can complete a pickup with the code or from the pickup request.
    if (pickedUp) pickupStatusLabel = "Picked up";

    return {
      invoice,
      appointment,
      pickupRequest,
      pickedUp,
      pickupStatusLabel,
      // A declined or cancelled request can be re-submitted with a new time.
      pickupActionable:
        invoice.status === "paid" &&
        !pickedUp &&
        !appointment &&
        (!requestStatus || requestStatus === "rejected" || requestStatus === "cancelled"),
    };
  });
}
