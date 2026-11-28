"use client";

import {
  LayoutDashboard,
  LogOut,
  Package,
  PanelsTopLeft,
  Settings,
  ShoppingBag,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { useAuth } from "@/components/admin/auth-provider";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/admin/", label: "Panel", icon: LayoutDashboard },
  { href: "/admin/products/", label: "Productos", icon: Package },
  { href: "/admin/orders/", label: "Pedidos", icon: ShoppingBag },
  { href: "/admin/landings/", label: "Landings", icon: PanelsTopLeft },
  { href: "/admin/settings/", label: "Ajustes", icon: Settings },
] as const;

const PAGE_META: Record<string, { title: string; description: string }> = {
  "/admin/": {
    title: "Panel",
    description: "El pulso de tu operación, en un solo lugar.",
  },
  "/admin/products/": {
    title: "Productos",
    description: "Cada producto tiene una landing. Edita una vez, se actualiza en vivo.",
  },
  "/admin/orders/": {
    title: "Pedidos",
    description: "Confirma por WhatsApp, despacha con Dropi y cierra el ciclo.",
  },
  "/admin/landings/": {
    title: "Landings",
    description: "Publica, despublica y revisa el rendimiento de cada página.",
  },
  "/admin/settings/": {
    title: "Ajustes",
    description: "Correo de pedidos, WhatsApp y datos de marca.",
  },
};

function isActive(pathname: string, href: string): boolean {
  if (href === "/admin/") return pathname === "/admin" || pathname === "/admin/";
  return pathname.startsWith(href);
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const meta = PAGE_META[pathname] ?? {
    title: "Panel",
    description: "Gestiona tu operación de contraentrega.",
  };

  return (
    <div className="min-h-screen bg-paper lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-ink text-paper lg:flex">
        <div className="flex items-center gap-3 px-6 py-7">
          <div className="grid size-9 place-items-center rounded-xl bg-lime text-ink">
            <span className="font-display text-lg font-bold leading-none">E</span>
          </div>
          <div>
            <p className="text-sm font-bold tracking-[0.18em]">EDROP</p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-paper/40">
              Control room
            </p>
          </div>
        </div>

        <nav className="mt-2 flex-1 space-y-1 px-3">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-lime text-ink"
                    : "text-paper/55 hover:bg-white/5 hover:text-paper",
                )}
              >
                <Icon
                  className={cn(
                    "size-4 transition-transform group-hover:scale-110",
                    active ? "text-ink" : "text-paper/40",
                  )}
                />
                {item.label}
                {active ? (
                  <span className="ml-auto size-1.5 rounded-full bg-ink/70" />
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-white/10 p-4">
          <div className="flex items-center gap-3 rounded-xl px-1 py-1">
            <div className="grid size-9 place-items-center rounded-full bg-lime/20 text-xs font-bold text-lime">
              {user?.email?.slice(0, 2).toUpperCase() ?? "AD"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-paper/80">
                {user?.email ?? "Administrador"}
              </p>
              <p className="text-[10px] uppercase tracking-[0.16em] text-paper/35">
                Admin
              </p>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              className="rounded-lg p-2 text-paper/40 transition-colors hover:bg-white/10 hover:text-paper"
              title="Cerrar sesión"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-ink/10 bg-paper/90 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="grid size-8 place-items-center rounded-lg bg-ink text-lime">
            <span className="font-display text-base font-bold leading-none">E</span>
          </div>
          <div>
            <p className="text-xs font-bold tracking-[0.18em]">EDROP</p>
            <p className="text-[9px] uppercase tracking-[0.18em] text-muted">
              {meta.title}
            </p>
          </div>
        </div>
      </header>

      <main className="px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-10">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8 hidden items-end justify-between lg:flex">
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted">
                EDrop / {meta.title}
              </p>
              <h1 className="font-display text-3xl tracking-tight text-ink">
                {meta.title}
              </h1>
              <p className="mt-1.5 max-w-xl text-sm text-muted">{meta.description}</p>
            </div>
            <p className="text-xs text-muted">
              {new Intl.DateTimeFormat("es-CO", {
                weekday: "long",
                day: "numeric",
                month: "long",
              }).format(new Date())}
            </p>
          </div>

          <div className="mb-6 lg:hidden">
            <h1 className="font-display text-2xl tracking-tight">{meta.title}</h1>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {meta.description}
            </p>
          </div>

          {children}
        </div>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-white/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-md lg:hidden">
        <div className="grid grid-cols-5 gap-1">
          {NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-xl px-1 py-1.5 text-[9px] font-semibold transition-colors",
                  active ? "text-forest" : "text-muted",
                )}
              >
                <span
                  className={cn(
                    "grid size-8 place-items-center rounded-lg transition-colors",
                    active ? "bg-lime text-ink" : "text-muted",
                  )}
                >
                  <Icon className="size-4" />
                </span>
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
