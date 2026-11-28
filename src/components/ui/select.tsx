"use client";

import { ChevronDown } from "lucide-react";
import type * as React from "react";

import { cn } from "@/lib/utils";

export function Select({
  className,
  children,
  ...props
}: React.ComponentProps<"select">) {
  return (
    <div className="relative">
      <select
        data-slot="select"
        className={cn(
          "h-11 w-full cursor-pointer appearance-none rounded-xl border border-ink/12 bg-white px-3.5 pr-10 text-sm text-ink transition-all duration-150 hover:border-ink/25 focus:border-lime-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime/40 disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted transition-colors"
      />
    </div>
  );
}
