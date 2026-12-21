import { Suspense } from "react";
import { CheckoutCancelPage } from "@/features/orders/components/checkout-cancel-page";

export default function OrdersCancelRoute() {
  return (
    <Suspense fallback={null}>
      <CheckoutCancelPage />
    </Suspense>
  );
}
