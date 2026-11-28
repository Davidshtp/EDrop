"use client";

import { Toaster as SonnerToaster } from "sonner";

export function Toaster() {
  return (
    <SonnerToaster
      position="top-right"
      toastOptions={{
        classNames: {
          toast:
            "!rounded-xl !border !border-ink/10 !bg-white !text-ink !shadow-lift !font-sans",
          title: "!text-sm !font-semibold",
          description: "!text-xs !text-muted",
        },
      }}
    />
  );
}
