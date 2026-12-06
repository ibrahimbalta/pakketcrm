import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import {
  EmptyState,
  ErrorState,
  OrderStatusBadge,
  QuoteStatusBadge,
} from "@/components/ui/state-views";

describe("PAKKETCRM State & Badge Components", () => {
  it("renders EmptyState with actionable CTA", () => {
    const onAction = vi.fn();
    render(
      <EmptyState
        title="Sipariş bulunamadı"
        description="Yeni sipariş ekleyin"
        actionLabel="Sipariş Ekle"
        onAction={onAction}
      />
    );
    expect(screen.getByText("Sipariş bulunamadı")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Sipariş Ekle" }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("renders ErrorState with accessible alert role", () => {
    const onRetry = vi.fn();
    render(<ErrorState onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Tekrar Dene/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("renders Turkish labels for Order and Quote status badges", () => {
    render(
      <div>
        <OrderStatusBadge status="IN_PRODUCTION" />
        <QuoteStatusBadge status="ACCEPTED" />
      </div>
    );
    expect(screen.getByText("Üretimde")).toBeInTheDocument();
    expect(screen.getByText("Onaylandı")).toBeInTheDocument();
  });
});
