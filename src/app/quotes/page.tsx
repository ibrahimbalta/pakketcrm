import React, { Suspense } from "react";
import { QuotesView } from "@/components/quotes/quotes-view";
import { TableSkeleton } from "@/components/ui/state-views";

export default function QuotesPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={6} />}>
      <QuotesView />
    </Suspense>
  );
}
