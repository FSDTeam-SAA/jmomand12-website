import { renderToStaticMarkup } from "react-dom/server";
import { DashboardOrderDetailPage } from "./components/dashboard-order-detail-page";
import { mapOrders } from "./utils";
import { getOrderPickup } from "@/features/orders/pickup";
import type { SalesOrder } from "@/features/orders/types";
import type { Invoice } from "./types";

const invoice = (extra: Partial<Invoice>) =>
  ({
    _id: "i1",
    invoiceNumber: "INV-1",
    inventoryId: "PRD-1",
    amount: 15.33,
    status: "paid",
    pickupCode: "AAAA1111",
    createdAt: "2026-12-28T20:21:00.000Z",
    paidAt: "2026-12-28T20:21:00.000Z",
    updatedAt: "2026-12-28T20:21:00.000Z",
    ...extra,
  }) as Invoice;

const appointment = (status: string) => ({ date: "2026-12-29", time: "19:46", status });
let current: Invoice[] = [];
let sales: SalesOrder[] = [];

jest.mock("./hooks/useDashboardData", () => ({
  useDashboardInvoices: () => ({ data: current }),
  useDashboardAppointments: () => ({ data: [] }),
  useDashboardSalesOrders: () => ({ data: sales }),
}));
jest.mock("next/navigation", () => ({ usePathname: () => "/dashboard/invoices/i1" }));
jest.mock("@/components/barcode", () => ({ Barcode: () => null }));

test("an item completed from the pickup request is picked up and cannot be booked again", () => {
  const [order] = mapOrders([invoice({ pickupAppointment: appointment("completed") })], []);
  expect(order.pickupStatusLabel).toBe("Picked up");
  expect(order.pickedUp).toBe(true);
  expect(order.pickupActionable).toBe(false);
});

test("the invoice page shows a completed pickup and its appointment", () => {
  current = [invoice({ pickupAppointment: appointment("completed") })];
  const html = renderToStaticMarkup(<DashboardOrderDetailPage invoiceId="i1" />);
  expect(html).toContain("Picked up");
  expect(html).toContain("Dec 29, 2026 at 7:46 PM");
  expect(html).not.toContain("Ready for pickup");
  expect(html).not.toContain("Pending");
  expect(html).not.toContain("ot scheduled");
});

test("a paid invoice without a request is still ready for pickup", () => {
  const [order] = mapOrders([invoice({})], []);
  expect(order.pickupStatusLabel).toBe("Ready for pickup");
  expect(order.pickupActionable).toBe(true);
});

const sale = (extra: Partial<SalesOrder>) =>
  ({
    _id: "o1",
    orderNumber: "ORD-1",
    items: [{ product: { _id: "p", title: "Lamp", inventoryId: "PRD-2" }, quantity: 1, price: 20 }],
    totalAmount: 20,
    status: "paid",
    pickupCode: "BBBB2222",
    paidAt: "2026-12-30T01:00:00.000Z",
    pickupDeadline: "2027-01-08",
    ...extra,
  }) as SalesOrder;

test("a Buy Now order opens as an invoice in the dashboard", () => {
  current = [];
  sales = [sale({ pickedUpAt: "2027-01-02T15:00:00.000Z" })];
  const html = renderToStaticMarkup(<DashboardOrderDetailPage invoiceId="o1" />);
  expect(html).toContain("ORD-1");
  expect(html).toContain("BBBB2222");
  expect(html).toContain("Picked up");
});

test("Buy Now pickup status follows the request, the hand-over and the deadline", () => {
  const during = new Date("2027-01-09T04:00:00Z"); // still Jan 8 at the warehouse
  const after = new Date("2027-01-09T15:00:00Z");
  expect(getOrderPickup(sale({}), during)).toMatchObject({ label: "Ready for pickup", actionable: true });
  expect(getOrderPickup(sale({}), after).actionable).toBe(false);
  expect(getOrderPickup(sale({ pickupAppointment: appointment("requested") }), during)).toMatchObject({
    label: "Pickup pending",
    scheduled: true,
    actionable: false,
  });
  expect(getOrderPickup(sale({ pickupAppointment: appointment("approved") }), after).label).toBe("Pickup confirmed");
  expect(getOrderPickup(sale({ pickedUpAt: "2027-01-02T15:00:00Z" }), after).label).toBe("Picked up");
});
