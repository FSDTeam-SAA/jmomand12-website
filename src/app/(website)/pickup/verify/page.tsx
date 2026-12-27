// Where the pickup QR code leads. Staff confirm the hand-over in the admin dashboard,
// which requires an admin login; this page itself shows nothing about the purchase.
const ADMIN_URL =
  process.env.NEXT_PUBLIC_ADMIN_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://admin.discountdealsdmv.com"
    : "http://localhost:3001");

export default async function PickupVerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <section className="container flex min-h-[60vh] items-center justify-center py-16">
      <div className="max-w-md rounded-3xl border border-[#dce6f5] bg-white p-10 text-center shadow-sm">
        {token ? (
          <>
            <h1 className="text-3xl font-bold text-[#111827]">Pickup pass</h1>
            <p className="mt-3 text-[#6b7280]">
              Show this QR code to our warehouse staff when you collect your item.
            </p>
            <a
              href={`${ADMIN_URL}/dashboard/invoices?code=${encodeURIComponent(token)}`}
              className="mt-6 inline-block rounded-xl bg-[#003da5] px-5 py-3 font-semibold text-white"
            >
              Warehouse staff: verify pickup
            </a>
          </>
        ) : (
          <p className="text-[#6b7280]">This pickup link is incomplete. Please scan the QR code again.</p>
        )}
      </div>
    </section>
  );
}
