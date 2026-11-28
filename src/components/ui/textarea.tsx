import type * as React from "react";

import { cn } from "@/lib/utils";

export function Textarea({
  className,
  ...props
}: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex min-h-28 w-full rounded-xl border border-ink/12 bg-white px-3.5 py-3 text-sm text-ink shadow-[0_1px_0_rgba(15,20,16,0.03)] transition-colors placeholder:text-muted/60 focus:border-forest/40 focus:bg-white focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
