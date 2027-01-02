"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { useClosingSoonAuctions } from "./closing-soon";

// Hero banner counting down to the live auction that closes first. Hidden when none is live.
export default function TodaysAuction() {
  const { data } = useClosingSoonAuctions();
  const auction = data?.data?.[0];
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!auction) return null;

  const secondsLeft = Math.max(
    0,
    Math.floor((new Date(auction.endsAt).getTime() - now) / 1000),
  );
  const parts = [
    { label: "Hours", value: Math.floor(secondsLeft / 3600) },
    { label: "Minutes", value: Math.floor((secondsLeft % 3600) / 60) },
    { label: "Seconds", value: secondsLeft % 60 },
  ];

  return (
    <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111B33] p-4 text-center shadow-xl sm:p-5">
      <h2 className="flex items-center justify-center gap-2 text-base font-extrabold uppercase text-white sm:text-lg">
        <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />
        Today&apos;s Auction
      </h2>
      <p className="mt-1 text-sm font-medium text-orange-300">
        Hurry! Auction closing soon
      </p>

      <div role="timer" className="mt-4 flex items-center gap-2">
        {parts.map((part, index) => (
          <Fragment key={part.label}>
            {index > 0 && (
              <span className="text-xl font-bold text-orange-500">:</span>
            )}
            <div className="flex-1 rounded-xl bg-[#25324F] py-3">
              <p className="text-3xl font-extrabold tabular-nums text-white">
                {String(part.value).padStart(2, "0")}
              </p>
              <p className="mt-1 text-[11px] font-medium uppercase text-blue-200">
                {part.label}
              </p>
            </div>
          </Fragment>
        ))}
      </div>

      <Link
        href={`/category?auctionId=${encodeURIComponent(auction._id)}&status=live_auction`}
        className="mt-4 block rounded-xl bg-orange-600 py-3 text-sm font-bold text-white transition-colors hover:bg-orange-700 sm:text-base"
      >
        Explore Today&apos;s Auction &rarr;
      </Link>
    </div>
  );
}
