import React, { Suspense } from "react";
import { CustomersView } from "@/components/customers/customers-view";
import { TableSkeleton } from "@/components/ui/state-views";

export default function CustomersPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={6} />}>
      <CustomersView />
    </Suspense>
  );
}
