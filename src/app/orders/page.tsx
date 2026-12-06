import React, { Suspense } from "react";
import { OrdersView } from "@/components/orders/orders-view";
import { TableSkeleton } from "@/components/ui/state-views";

export default function OrdersPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={6} />}>
      <OrdersView />
    </Suspense>
  );
}
