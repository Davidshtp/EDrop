import type { LucideIcon } from "lucide-react";
import type * as React from "react";

import { cn } from "@/lib/utils";

interface StatCardProps extends React.ComponentProps<"div"> {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  tone?: "light" | "dark" | "lime";
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "light",
  className,
  ...props
}: StatCardProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border p-5 shadow-soft",
        tone === "light" && "border-ink/10 bg-white",
        tone === "dark" && "border-ink bg-ink text-paper",
        tone === "lime" && "border-lime-strong/40 bg-lime text-ink",
        className,
      )}
      {...props}
    >
      <div className="flex items-start justify-between gap-4">
        <p
          className={cn(
            "text-[10px] font-semibold uppercase tracking-[0.2em]",
            tone === "dark" ? "text-paper/45" : "text-ink/45",
          )}
        >
          {label}
        </p>
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-xl",
            tone === "light" && "bg-ink/5 text-ink/60",
            tone === "dark" && "bg-lime text-ink",
            tone === "lime" && "bg-ink text-lime",
          )}
        >
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-5 font-display text-4xl tracking-tight">{value}</p>
      <p
        className={cn(
          "mt-1.5 text-xs leading-relaxed",
          tone === "dark" ? "text-paper/50" : "text-ink/50",
        )}
      >
        {hint}
      </p>
    </div>
  );
}
