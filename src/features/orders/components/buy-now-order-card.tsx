"use client";

import Link from "next/link";
import { CalendarRange } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  formatDateTime,
  formatMoney,
  formatPickupTime,
  formatShortDate,
} from "@/features/dashboard/utils";
import { getOrderImage, getOrderPickup, getOrderTitle } from "../pickup";
import type { SalesOrder } from "../types";

export function BuyNowOrderCard({
  order,
  onSchedule,
}: {
  order: SalesOrder;
  onSchedule: () => void;
}) {
  const pickup = getOrderPickup(order);
  const image = getOrderImage(order);
  const appointment = order.pickupAppointment;

  return (
    <article className="rounded-2xl border border-[#dce6f5] bg-white p-4 shadow-sm transition-all hover:shadow-md sm:p-5">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-center">
        <div className="flex flex-1 items-start gap-4">
          <div className="h-28 w-28 shrink-0 overflow-hidden rounded-2xl border border-slate-100 bg-[#f3f4f6]">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt={getOrderTitle(order)} className="h-full w-full object-cover" />
            ) : null}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="truncate text-xl font-bold text-[#111827] sm:text-2xl">
                {getOrderTitle(order)}
              </h2>
              <span className="rounded-md bg-[#dcfce7] px-3 py-1 text-xs font-semibold text-[#15803d]">
                PAID
              </span>
              <span className="rounded-md bg-[#eef4ff] px-3 py-1 text-xs font-semibold text-[#003da5]">
                BUY NOW
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4 xl:grid-cols-4">
              <Field label="Invoice" value={order.orderNumber} />
              <Field label="Amount" value={formatMoney(order.totalAmount)} />
              <Field label="Order date" value={formatDateTime(order.paidAt ?? order.createdAt)} />
              <Field label="Pickup status" value={pickup.label} />
            </div>

            {appointment && (pickup.scheduled || pickup.pickedUp) ? (
              <div className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-xl border border-[#bbf7d0] bg-[#ecfdf5] px-4 py-2.5 text-sm text-[#047857]">
                <CalendarRange className="h-4 w-4" />
                <span className="font-semibold">
                  {pickup.pickedUp
                    ? "Picked up. Appointment:"
                    : appointment.status === "approved"
                      ? "Confirmed pickup:"
                      : "Pending pickup:"}
                </span>
                <span>
                  {formatShortDate(appointment.date)} at {formatPickupTime(appointment.time)}
                </span>
              </div>
            ) : pickup.actionable && order.pickupDeadline ? (
              <p className="mt-4 text-sm text-[#6b7280]">
                Please collect by{" "}
                <span className="font-semibold text-[#111827]">
                  {formatShortDate(order.pickupDeadline)}
                </span>
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex w-full shrink-0 flex-col gap-2.5 xl:w-[220px]">
          <Button
            asChild
            variant="outline"
            className="h-11 rounded-xl border-[#fe6819] text-sm font-semibold text-[#fe6819] transition-colors hover:bg-[#fff3eb] hover:text-[#fe6819]"
          >
            <Link href={`/dashboard/invoices/${order._id}`}>View Invoice</Link>
          </Button>
          {pickup.actionable ? (
            <Button
              type="button"
              onClick={onSchedule}
              className="h-11 rounded-xl bg-[#fe6819] text-sm font-semibold text-white transition-colors hover:bg-[#e45c12]"
            >
              Schedule Pickup
            </Button>
          ) : (
            <div className="rounded-xl border border-[#dce6f5] bg-[#f8fbff] px-4 py-2.5 text-center text-xs font-medium text-[#6b7280] sm:text-sm">
              {pickup.pickedUp ? "Pickup Completed" : pickup.label}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-[#6b7280]">{label}</p>
      <p className="mt-1 text-sm font-semibold text-[#111827]">{value}</p>
    </div>
  );
}
