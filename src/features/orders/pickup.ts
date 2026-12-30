import type { SalesOrder } from "./types";

// What the customer sees and can do about collecting a Buy Now order.
export function getOrderPickup(order: SalesOrder, now = new Date()) {
  const status = order.pickupAppointment?.status;
  const pickedUp = Boolean(order.pickedUpAt) || status === "completed";
  // Deadlines are calendar days at the warehouse.
  const today = now.toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  const expired = Boolean(order.pickupDeadline && today > order.pickupDeadline);
  const open = !status || status === "rejected" || status === "cancelled";

  let label = "Ready for pickup";
  if (expired && open) label = "Pickup period ended - please contact us";
  else if (status === "requested") label = "Pickup pending";
  else if (status === "approved") label = "Pickup confirmed";
  else if (status === "rejected") label = "Pickup declined - please choose a new time";
  else if (status === "cancelled") label = "Pickup cancelled - please choose a new time";
  if (pickedUp) label = "Picked up";

  return {
    label,
    pickedUp,
    scheduled: !pickedUp && (status === "requested" || status === "approved"),
    actionable: order.status === "paid" && !pickedUp && open && !expired,
  };
}

export function getOrderTitle(order: SalesOrder) {
  const titles = order.items.map((item) =>
    typeof item.product === "string" || !item.product ? "Item" : item.product.title,
  );
  return titles.length > 1 ? `${titles[0]} + ${titles.length - 1} more` : (titles[0] ?? "Order");
}

export function getOrderImage(order: SalesOrder) {
  for (const item of order.items) {
    if (typeof item.product !== "string" && item.product?.images?.[0]?.url) {
      return item.product.images[0].url;
    }
  }
  return undefined;
}
