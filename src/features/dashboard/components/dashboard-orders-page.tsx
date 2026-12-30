"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  CalendarRange,
  PackageSearch,
  X,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardShell } from "./dashboard-shell";
import {
  getPickupFeePreview,
  getPickupOptions,
  type PickupOptions,
  type PickupFeePreview,
} from "../api/dashboard.api";
import {
  useCreatePickupScheduleRequest,
  useDashboardAppointments,
  useDashboardInvoices,
  useDashboardPickupRequests,
  useDashboardProfile,
  useDashboardSalesOrders,
} from "../hooks/useDashboardData";
import { BuyNowOrderCard } from "@/features/orders/components/buy-now-order-card";
import { getOrderPickup } from "@/features/orders/pickup";
import {
  formatDateTime,
  formatMoney,
  formatPickupTime,
  formatSlotWindow,
  mapOrders,
} from "../utils";

const PAGE_SIZE = 6;

type FilterKey = "all" | "ready" | "scheduled" | "completed";

// 'YYYY-MM-DD' shown as e.g. "Sat, Jan 2"
const formatDay = (day: string) => format(parseISO(day), "EEE, MMM d");

export function DashboardOrdersPage() {
  const profile = useDashboardProfile();
  const invoices = useDashboardInvoices();
  const appointments = useDashboardAppointments();
  const pickupRequests = useDashboardPickupRequests();
  const salesOrders = useDashboardSalesOrders();
  const createPickupRequest = useCreatePickupScheduleRequest();
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<FilterKey>("all");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [scheduleData, setScheduleData] = useState<PickupOptions | null>(null);
  const [activeInvoiceNumber, setActiveInvoiceNumber] = useState<string | null>(
    null,
  );
  const [activeAuctionId, setActiveAuctionId] = useState<string | null>(null);
  const [activeProductId, setActiveProductId] = useState<string | null>(null);
  // Set when the pickup being scheduled is for a Buy Now order.
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [selectedPickupDate, setSelectedPickupDate] = useState("");
  const [selectedPickupTime, setSelectedPickupTime] = useState("");
  const [feePreview, setFeePreview] = useState<PickupFeePreview | null>(null);
  const [feeAcknowledged, setFeeAcknowledged] = useState(false);
  // The fee must be shown before a late date can be submitted, so submitting stays blocked
  // while it is loading or if it could not be loaded.
  const [feeCheck, setFeeCheck] = useState<"ready" | "loading" | "error">("ready");
  const [feeCheckAttempt, setFeeCheckAttempt] = useState(0);

  // When the customer picks a date after the original window, show the hold fee
  // before they confirm.
  useEffect(() => {
    setFeeAcknowledged(false);
    setFeeCheck("ready");
    if (!scheduleData || !activeAuctionId || !selectedPickupDate) {
      setFeePreview(null);
      return;
    }
    if (!scheduleData.lateDates.includes(selectedPickupDate)) {
      setFeePreview(null);
      return;
    }
    let cancelled = false;
    setFeePreview(null);
    setFeeCheck("loading");
    getPickupFeePreview({
      auctionId: activeAuctionId,
      ...(activeProductId ? { productId: activeProductId } : {}),
      pickupDate: selectedPickupDate,
    })
      .then((preview) => {
        if (cancelled) return;
        setFeePreview(preview);
        setFeeCheck("ready");
      })
      .catch(() => {
        if (!cancelled) setFeeCheck("error");
      });
    return () => {
      cancelled = true;
    };
  }, [scheduleData, activeAuctionId, activeProductId, selectedPickupDate, feeCheckAttempt]);

  const orders = useMemo(
    () => mapOrders(invoices.data, appointments.data, pickupRequests.data),
    [appointments.data, invoices.data, pickupRequests.data],
  );

  const filteredOrders = useMemo(() => {
    switch (filter) {
      case "ready":
        return orders.filter((order) => order.pickupActionable);
      case "scheduled":
        return orders.filter(
          (order) =>
            !order.pickedUp &&
            (order.appointment?.status === "scheduled" ||
            order.pickupRequest?.status === "requested" ||
            order.pickupRequest?.status === "approved" ||
            order.pickupRequest?.status === "scheduled"),
        );
      case "completed":
        return orders.filter((order) => order.pickedUp);
      default:
        return orders;
    }
  }, [filter, orders]);

  const paidBuyNow = useMemo(
    () =>
      (salesOrders.data ?? [])
        .filter((order) => order.status === "paid")
        .map((order) => ({ order, pickup: getOrderPickup(order) })),
    [salesOrders.data],
  );

  // Auction wins and Buy Now orders in one list, newest first.
  const entries = useMemo(() => {
    const buyNow = paidBuyNow.filter(({ pickup }) =>
      filter === "ready"
        ? pickup.actionable
        : filter === "scheduled"
          ? pickup.scheduled
          : filter === "completed"
            ? pickup.pickedUp
            : true,
    );
    return [
      ...filteredOrders.map((order) => ({
        kind: "auction" as const,
        date: order.invoice.paidAt ?? order.invoice.createdAt,
        order,
      })),
      ...buyNow.map(({ order }) => ({
        kind: "buy-now" as const,
        date: order.paidAt ?? order.createdAt ?? "",
        order,
      })),
    ].sort((a, b) => b.date.localeCompare(a.date));
  }, [filter, filteredOrders, paidBuyNow]);

  const readyCount =
    orders.filter((order) => order.pickupActionable).length +
    paidBuyNow.filter(({ pickup }) => pickup.actionable).length;

  const totalPages = Math.max(1, Math.ceil(entries.length / PAGE_SIZE));
  const paginatedEntries = entries.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );

  const isLoading =
    profile.isLoading ||
    invoices.isLoading ||
    appointments.isLoading ||
    pickupRequests.isLoading ||
    salesOrders.isLoading;
  const isError =
    profile.isError ||
    invoices.isError ||
    appointments.isError ||
    pickupRequests.isError ||
    salesOrders.isError;

  // Handler to fetch schedule and open modal
  const handleOpenScheduleModal = async (
    auctionId: string | undefined,
    invoiceNum: string,
    productId?: string,
    orderId?: string,
  ) => {
    setActiveInvoiceNumber(invoiceNum);
    setIsModalOpen(true);
    setModalLoading(true);
    setModalError(null);
    setScheduleData(null);
    setActiveAuctionId(auctionId ?? null);
    setActiveProductId(productId ?? null);
    setActiveOrderId(orderId ?? null);
    setSelectedPickupDate("");
    setSelectedPickupTime("");

    try {
      if (!auctionId && !orderId) {
        throw new Error("Auction information is missing for this invoice.");
      }

      const data = await getPickupOptions(
        orderId ? { orderId } : { auctionId: auctionId as string },
      );
      setScheduleData(data);
      const first = data.regularDates[0] ?? "";
      setSelectedPickupDate(first);
      setSelectedPickupTime(data.times[first]?.[0] ?? "");
    } catch (err: unknown) {
      const apiMessage =
        typeof err === "object" &&
        err !== null &&
        "response" in err &&
        typeof err.response === "object" &&
        err.response !== null &&
        "data" in err.response &&
        typeof err.response.data === "object" &&
        err.response.data !== null &&
        "message" in err.response.data &&
        typeof err.response.data.message === "string"
          ? err.response.data.message
          : null;
      const errorMessage =
        apiMessage ??
        (err instanceof Error
          ? err.message
          : "An error occurred while loading schedule.");
      setModalError(errorMessage);
    } finally {
      setModalLoading(false);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setScheduleData(null);
    setModalError(null);
    setActiveAuctionId(null);
    setActiveProductId(null);
    setActiveOrderId(null);
    setSelectedPickupDate("");
    setSelectedPickupTime("");
    setFeePreview(null);
    setFeeAcknowledged(false);
  };

  const handleSubmitPickupRequest = async () => {
    if (!profile.data?._id || (!activeAuctionId && !activeOrderId)) {
      toast.error("We couldn't prepare this pickup request.");
      return;
    }

    if (!selectedPickupDate || !selectedPickupTime) {
      toast.error("Please select a pickup date and time.");
      return;
    }

    try {
      await createPickupRequest.mutateAsync({
        userId: profile.data._id,
        ...(activeOrderId
          ? { orderId: activeOrderId }
          : {
              auctionId: activeAuctionId ?? undefined,
              ...(activeProductId ? { productId: activeProductId } : {}),
            }),
        pickupDate: selectedPickupDate,
        pickupTime: selectedPickupTime,
      });
      toast.success("Pickup request submitted.");
      closeModal();
    } catch (err: unknown) {
      const apiMessage =
        typeof err === "object" &&
        err !== null &&
        "response" in err &&
        typeof err.response === "object" &&
        err.response !== null &&
        "data" in err.response &&
        typeof err.response.data === "object" &&
        err.response.data !== null &&
        "message" in err.response.data &&
        typeof err.response.data.message === "string"
          ? err.response.data.message
          : null;

      toast.error(
        apiMessage ??
          (err instanceof Error
            ? err.message
            : "We couldn't submit this pickup request."),
      );
    }
  };

  return (
    <DashboardShell
      title="Invoices"
      description="Review invoice status, payment completion, and pickup scheduling across your auction wins and Buy Now orders."
      action={
        <div className="rounded-2xl border border-[#dce6f5] bg-[#f8fbff] px-4 py-3 text-sm text-[#6b7280]">
          Ready to schedule:{" "}
          <span className="font-semibold text-[#111827]">
            {readyCount}
          </span>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Filter Pills */}
        <div className="flex flex-wrap gap-3 border-b border-[#dce6f5] pb-4">
          {[
            ["all", "All"],
            ["ready", "Ready for pickup"],
            ["scheduled", "Scheduled"],
            ["completed", "Completed"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setFilter(key as FilterKey);
                setPage(1);
              }}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                filter === key
                  ? "bg-[#fe6819] text-white"
                  : "bg-[#f5f5f5] text-[#525252] hover:bg-[#fff1e7]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Content Body */}
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-48 rounded-2xl" />
            ))}
          </div>
        ) : isError ? (
          <div className="rounded-2xl border border-[#fecaca] bg-[#fff7f7] p-6 text-[#991b1b]">
            We couldn&apos;t load your invoices right now.
          </div>
        ) : paginatedEntries.length ? (
          <div className="space-y-4">
            {paginatedEntries.map((entry) => {
              if (entry.kind === "buy-now") {
                return (
                  <BuyNowOrderCard
                    key={entry.order._id}
                    order={entry.order}
                    onSchedule={() =>
                      handleOpenScheduleModal(
                        undefined,
                        entry.order.orderNumber,
                        undefined,
                        entry.order._id,
                      )
                    }
                  />
                );
              }

              const order = entry.order;
              const product = order.invoice.product;
              const pickupActionLabel = order.pickedUp
                ? "Pickup Completed"
                : order.appointment?.status === "scheduled"
                  ? "Pickup Reserved"
                  : order.appointment?.status === "cancelled" ||
                        order.pickupRequest?.status === "cancelled"
                      ? "Pickup Cancelled"
                      : order.pickupRequest?.status === "approved"
                        ? "Pickup Confirmed"
                        : order.pickupRequest?.status === "scheduled"
                          ? "Pickup Scheduled"
                          : order.pickupRequest
                            ? "Pickup Pending"
                            : "No Action Needed";

              return (
                <article
                  key={order.invoice._id}
                  className="rounded-2xl border border-[#dce6f5] bg-white p-4 sm:p-5 shadow-sm transition-all hover:shadow-md"
                >
                  <div className="flex flex-col gap-5 xl:flex-row xl:items-center">
                    <div className="flex flex-1 items-start gap-4">
                      {/* Product Thumbnail */}
                      <div className="h-28 w-28 shrink-0 overflow-hidden rounded-2xl bg-[#f3f4f6] border border-slate-100">
                        {product?.images?.[0]?.url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={product.images[0].url}
                            alt={product.title ?? "Product Image"}
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </div>

                      {/* Product Metadata */}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h2 className="text-xl sm:text-2xl font-bold text-[#111827] truncate">
                            {product?.title ?? "Auction item"}
                          </h2>
                          <span
                            className={`rounded-md px-3 py-1 text-xs font-semibold ${
                              order.invoice.status === "paid"
                                ? "bg-[#dcfce7] text-[#15803d]"
                                : "bg-[#fff1f2] text-[#b91c1c]"
                            }`}
                          >
                            {order.invoice.status
                              .replaceAll("_", " ")
                              .toUpperCase()}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-[#6b7280]">
                          {product?.category ?? "Category unavailable"}
                        </p>

                        <div className="mt-4 grid gap-4 grid-cols-2 sm:grid-cols-2 xl:grid-cols-4">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-[#6b7280]">
                              Invoice
                            </p>
                            <p className="mt-1 text-base sm:text-lg font-bold text-[#111827]">
                              {order.invoice.invoiceNumber}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-[#6b7280]">
                              Amount
                            </p>
                            <p className="mt-1 text-base sm:text-lg font-bold text-[#111827]">
                              {formatMoney(order.invoice.amount)}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-[#6b7280]">
                              Order date
                            </p>
                            <p className="mt-1 text-sm font-semibold text-[#111827]">
                              {formatDateTime(
                                order.invoice.paidAt ?? order.invoice.createdAt,
                              )}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-[#6b7280]">
                              Pickup status
                            </p>
                            <p className="mt-1 text-sm font-semibold text-[#111827]">
                              {order.pickupStatusLabel}
                            </p>
                          </div>
                        </div>

                        {order.appointment?.slot ? (
                          <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#f8fbff] border border-[#dce6f5] px-4 py-2.5 text-sm text-[#4b5563]">
                            <CalendarRange className="h-4 w-4 text-[#003da5]" />
                            <span>
                              {formatSlotWindow(order.appointment.slot)}
                            </span>
                          </div>
                        ) : null}

                        {order.pickupRequest &&
                        !order.appointment &&
                        order.pickupRequest.status !== "rejected" &&
                        order.pickupRequest.status !== "cancelled" ? (
                          <div className="mt-4 inline-flex flex-wrap items-center gap-2 rounded-xl border border-[#bbf7d0] bg-[#ecfdf5] px-4 py-2.5 text-sm text-[#047857]">
                            <CalendarRange className="h-4 w-4" />
                            <span className="font-semibold">
                              {order.pickedUp
                                ? "Picked up. Appointment:"
                                : order.pickupRequest.status === "approved"
                                  ? "Confirmed pickup:"
                                  : "Pending pickup:"}
                            </span>
                            <span>
                              {format(
                                parseISO(order.pickupRequest.pickupDate),
                                "MMM d, yyyy",
                              )}{" "}
                              at {formatPickupTime(order.pickupRequest.pickupTime)}
                            </span>
                            {order.pickupRequest.isAlternativeDate &&
                            order.pickupRequest.feeAmount ? (
                              <span className="w-full text-xs font-medium text-[#92400e]">
                                Alternative date - warehouse hold fee{" "}
                                {formatMoney(order.pickupRequest.feeAmount)} (
                                {order.pickupRequest.feeStatus === "waived"
                                  ? "waived"
                                  : order.pickupRequest.feeStatus === "collected"
                                    ? "collected"
                                    : order.pickupRequest.feeStatus === "due"
                                      ? "due at pickup"
                                      : "applies once approved"}
                                )
                              </span>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {/* Action Buttons Container */}
                    <div className="flex w-full flex-col gap-2.5 xl:w-[220px] shrink-0">
                      {/* View Invoice Button */}
                      <Button
                        asChild
                        variant="outline"
                        className="h-11 rounded-xl border-[#fe6819] text-[#fe6819] hover:bg-[#fff3eb] hover:text-[#fe6819] font-semibold text-sm transition-colors"
                      >
                        <Link href={`/dashboard/invoices/${order.invoice._id}`}>
                          {order.invoice.status === "paid"
                            ? "View Invoice"
                            : "View Details"}
                        </Link>
                      </Button>

                      {/* Schedule Pickup Action / Status Indicator */}
                      {order.pickupActionable ? (
                        <Button
                          type="button"
                          onClick={() =>
                            handleOpenScheduleModal(
                              order.invoice.auction?._id,
                              order.invoice.invoiceNumber,
                              order.invoice.product?._id,
                            )
                          }
                          className="h-11 rounded-xl bg-[#fe6819] hover:bg-[#e45c12] text-white font-semibold text-sm shadow-xs transition-colors"
                        >
                          Schedule Pickup
                        </Button>
                      ) : (
                        <div className="rounded-xl border border-[#dce6f5] bg-[#f8fbff] px-4 py-2.5 text-center text-xs sm:text-sm font-medium text-[#6b7280]">
                          {pickupActionLabel}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}

            {/* Pagination Controls */}
            <div className="flex flex-col gap-4 border-t border-[#dce6f5] pt-4 md:flex-row md:items-center md:justify-between">
              <p className="text-sm text-[#6b7280]">
                Showing {(page - 1) * PAGE_SIZE + 1} to{" "}
                {Math.min(page * PAGE_SIZE, entries.length)} of {entries.length} results
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="rounded-xl border-[#dce6f5]"
                  disabled={page === 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="rounded-xl bg-[#fe6819] px-4 py-2 text-sm font-semibold text-white">
                  {page}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="rounded-xl border-[#dce6f5]"
                  disabled={page === totalPages}
                  onClick={() =>
                    setPage((current) => Math.min(totalPages, current + 1))
                  }
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        ) : (
          /* Empty State */
          <div className="rounded-2xl border border-dashed border-[#dce6f5] bg-white p-10 text-center">
            <PackageSearch className="mx-auto h-10 w-10 text-[#94a3b8]" />
            <p className="mt-4 text-xl font-semibold text-[#111827]">
              No matching invoices
            </p>
            <p className="mt-2 text-sm text-[#6b7280]">
              Once invoices are created for your account, they&apos;ll appear
              here with pickup actions.
            </p>
          </div>
        )}
      </div>

      {/* PICKUP SCHEDULE MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="relative flex max-h-[calc(100vh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-xl transition-all">
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Schedule Pickup
                </h3>
                {activeInvoiceNumber && (
                  <p className="text-xs text-slate-500 mt-0.5">
                    Invoice:{" "}
                    <span className="font-semibold text-slate-700">
                      {activeInvoiceNumber}
                    </span>
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content Body */}
            <div className="overflow-y-auto px-5 py-4">
              {modalLoading ? (
                <div className="flex flex-col items-center justify-center py-8 text-slate-500">
                  <Loader2 className="h-8 w-8 animate-spin text-[#fe6819]" />
                  <p className="mt-3 text-sm font-medium">
                    Fetching schedule dates...
                  </p>
                </div>
              ) : modalError ? (
                <div className="rounded-xl bg-red-50 p-4 border border-red-100 text-center text-sm text-red-600">
                  {modalError}
                </div>
              ) : scheduleData ? (
                <div className="space-y-3">
                  {[
                    { title: activeOrderId ? "Pickup dates" : "Weekend pickup", dates: scheduleData.regularDates },
                    { title: "Later that week (hold fee applies)", dates: scheduleData.lateDates },
                  ].map((group) =>
                    group.dates.length ? (
                      <div key={group.title}>
                        <p className="text-sm font-bold text-slate-900">{group.title}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {group.dates.map((date) => (
                            <button
                              type="button"
                              key={date}
                              onClick={() => {
                                setSelectedPickupDate(date);
                                setSelectedPickupTime(scheduleData.times[date]?.[0] ?? "");
                              }}
                              className={`h-10 rounded-lg border px-3 text-sm font-semibold ${
                                selectedPickupDate === date
                                  ? "border-[#fe6819] bg-[#fe6819] text-white"
                                  : "border-slate-200 bg-white text-slate-900"
                              }`}
                            >
                              {formatDay(date)}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null,
                  )}

                  {selectedPickupDate ? (
                    <div>
                      <p className="text-sm font-bold text-slate-900">Time</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {(scheduleData.times[selectedPickupDate] ?? []).map((time) => (
                          <button
                            type="button"
                            key={time}
                            onClick={() => setSelectedPickupTime(time)}
                            className={`h-10 rounded-lg border px-3 text-sm font-semibold ${
                              selectedPickupTime === time
                                ? "border-[#003da5] bg-[#003da5] text-white"
                                : "border-slate-200 bg-white text-slate-900"
                            }`}
                          >
                            {format(parseISO(`2000-01-01T${time}`), "h:mm a")}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                    {activeOrderId
                      ? `Please collect your order by ${formatDay(scheduleData.deadline)}. If you cannot make any of these dates, please contact us.`
                      : scheduleData.regularDates.length || scheduleData.lateDates.length
                      ? `We hold your item until ${formatDay(scheduleData.deadline)}. After that it is relisted.`
                      : `The hold period ended on ${formatDay(scheduleData.deadline)}. Please contact us.`}
                  </p>

                  {feeCheck === "loading" ? (
                    <p className="text-xs text-slate-500">
                      Checking the hold fee for this date...
                    </p>
                  ) : feeCheck === "error" ? (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-[#fecaca] bg-[#fff7f7] p-3 text-xs text-[#991b1b]">
                      <span>
                        We couldn&apos;t check the hold fee for this date, so it can&apos;t be
                        submitted yet.
                      </span>
                      <button
                        type="button"
                        onClick={() => setFeeCheckAttempt((attempt) => attempt + 1)}
                        className="shrink-0 font-semibold underline"
                      >
                        Try again
                      </button>
                    </div>
                  ) : null}

                  {feePreview?.applies ? (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      <p className="font-semibold">
                        Warehouse hold fee: {formatMoney(feePreview.feeAmount)}
                      </p>
                      <p className="mt-1 font-medium">
                        This date is after the pickup weekend.{" "}
                        {feePreview.carriedForward
                          ? "The same fee already applies to this order, so no additional fee is added."
                          : `A ${feePreview.feePercent}% hold fee on your winning bid applies once this late date is approved.`}{" "}
                        It is collected at the warehouse when you pick up.
                      </p>
                      <label className="mt-2 flex items-start gap-2 font-semibold">
                        <input
                          type="checkbox"
                          checked={feeAcknowledged}
                          onChange={(event) =>
                            setFeeAcknowledged(event.target.checked)
                          }
                          className="mt-0.5"
                        />
                        <span>I understand and accept this fee.</span>
                      </label>
                    </div>
                  ) : null}

                </div>
              ) : null}
            </div>

            {/* Modal Footer */}
            <div className="flex shrink-0 flex-col gap-3 border-t border-slate-100 bg-white px-5 py-4 sm:flex-row sm:justify-end">
              <Button
                type="button"
                onClick={closeModal}
                variant="outline"
                className="h-10 rounded-xl border-slate-200 px-6 text-sm font-semibold"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleSubmitPickupRequest}
                disabled={
                  !scheduleData ||
                  !selectedPickupDate ||
                  !selectedPickupTime ||
                  feeCheck !== "ready" ||
                  (feePreview?.applies === true && !feeAcknowledged) ||
                  createPickupRequest.isPending
                }
                className="h-10 rounded-xl bg-[#fe6819] px-6 text-sm font-semibold text-white hover:bg-[#e45c12]"
              >
                {createPickupRequest.isPending
                  ? "Submitting..."
                  : "Submit Request"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
