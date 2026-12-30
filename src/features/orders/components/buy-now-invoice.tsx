import { Barcode } from "@/components/barcode";
import {
  formatDateTime,
  formatMoney,
  formatPickupTime,
  formatShortDate,
} from "@/features/dashboard/utils";
import { getOrderPickup } from "../pickup";
import type { SalesOrder } from "../types";

const label = "text-xs font-semibold uppercase tracking-[0.14em] text-[#6b7280]";
const card = "rounded-2xl border border-[#dce6f5] bg-white p-6";

export function BuyNowInvoice({ order }: { order: SalesOrder }) {
  const pickup = getOrderPickup(order);
  const isPaid = order.status === "paid";
  const appointment = order.pickupAppointment;

  const summary = [
    ["Invoice", order.orderNumber],
    ["Total paid", isPaid ? formatMoney(order.totalAmount) : "Not paid"],
    ["Pickup status", isPaid ? pickup.label : "Not available"],
    ["Pickup code", isPaid ? order.pickupCode : "After payment"],
  ];

  return (
    <div className="space-y-6">
      <section className={card}>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {summary.map(([title, value]) => (
            <div key={title} className="rounded-2xl bg-[#f8fbff] p-4">
              <p className={label}>{title}</p>
              <p className="mt-2 text-lg font-bold text-[#111827]">{value}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <section className={card}>
          <h2 className="text-2xl font-semibold text-[#111827]">Items</h2>
          <ul className="mt-5 divide-y divide-[#dce6f5]">
            {order.items.map((item, index) => {
              const product = typeof item.product === "string" ? null : item.product;
              return (
                <li key={product?._id ?? index} className="space-y-3 py-4">
                  <div className="flex justify-between gap-4">
                    <p className="font-semibold text-[#111827]">
                      {item.quantity} x {product?.title ?? "Item"}
                    </p>
                    <p className="font-semibold text-[#111827]">
                      {formatMoney(item.price * item.quantity)}
                    </p>
                  </div>
                  {product?.inventoryId ? <Barcode value={product.inventoryId} /> : null}
                </li>
              );
            })}
          </ul>
          <dl className="space-y-2 border-t border-[#dce6f5] pt-4 text-sm text-[#6b7280]">
            {order.subtotal != null && order.salesTaxAmount != null ? (
              <>
                <Row title="Subtotal" value={formatMoney(order.subtotal)} />
                <Row
                  title={`${order.stateTaxLabel || "Sales tax"} (${order.stateTaxRate ?? 0}%)`}
                  value={formatMoney(order.salesTaxAmount)}
                />
              </>
            ) : null}
            <Row title="Total" value={formatMoney(order.totalAmount)} />
            <Row title="Paid" value={order.paidAt ? formatDateTime(order.paidAt) : "Not paid"} />
          </dl>
        </section>

        {isPaid ? (
          <section className={card}>
            <h2 className="text-2xl font-semibold text-[#111827]">Pickup</h2>
            <dl className="mt-5 space-y-3 text-sm text-[#6b7280]">
              <Row title="Status" value={pickup.label} />
              <Row
                title="Appointment"
                value={
                  appointment
                    ? `${formatShortDate(appointment.date)} at ${formatPickupTime(appointment.time)}`
                    : "Not scheduled"
                }
              />
              {order.pickedUpAt ? (
                <Row title="Picked up" value={formatDateTime(order.pickedUpAt)} />
              ) : order.pickupDeadline ? (
                <Row title="Collect by" value={formatShortDate(order.pickupDeadline)} />
              ) : null}
            </dl>
            <div className="mt-5 flex flex-col items-center gap-3 rounded-2xl bg-[#f8fbff] p-5">
              {order.pickupQrDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={order.pickupQrDataUrl} alt="Pickup QR code" className="h-40 w-40" />
              ) : null}
              <p className="text-lg font-bold text-[#111827]">{order.pickupCode}</p>
              <p className="text-sm text-[#6b7280]">Show this at the warehouse.</p>
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}

function Row({ title, value }: { title: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt>{title}</dt>
      <dd className="text-right font-semibold text-[#111827]">{value}</dd>
    </div>
  );
}
