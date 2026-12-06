"use client";

import React from "react";
import { OverlayScrollbarsComponent } from "overlayscrollbars-react";
import { cn } from "@/lib/utils";

interface PakketScrollProps {
  children: React.ReactNode;
  className?: string;
  autoHide?: "never" | "scroll" | "leave" | "move";
}

export function PakketScroll({
  children,
  className,
  autoHide = "leave",
}: PakketScrollProps) {
  return (
    <OverlayScrollbarsComponent
      defer
      className={cn("scroll-subtle", className)}
      options={{
        scrollbars: {
          theme: "os-theme-pakketcrm",
          autoHide,
          autoHideDelay: 350,
          clickScroll: true,
        },
        overflow: {
          x: "hidden",
          y: "scroll",
        },
      }}
    >
      {children}
    </OverlayScrollbarsComponent>
  );
}
