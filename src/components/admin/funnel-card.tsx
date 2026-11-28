import { ArrowDownRight, Eye, FormInput, ShoppingBag } from "lucide-react";

import { cn } from "@/lib/utils";

interface FunnelCardProps {
  visits: number;
  formStarts: number;
  formSubmits: number;
  orders: number;
}

interface FunnelRow {
  label: string;
  value: number;
  icon: typeof Eye;
  bar: string;
  iconClass: string;
}

export function FunnelCard({
  visits,
  formStarts,
  formSubmits,
  orders,
}: FunnelCardProps) {
  const pct = (value: number) =>
    visits > 0 ? Math.round((value / visits) * 100) : 0;

  const overall = pct(orders);

  const rows: FunnelRow[] = [
    {
      label: "Visitas únicas",
      value: visits,
      icon: Eye,
      bar: "bg-ink",
      iconClass: "bg-ink/8 text-ink",
    },
    {
      label: "Formularios iniciados",
      value: formStarts,
      icon: FormInput,
      bar: "bg-forest",
      iconClass: "bg-forest/10 text-forest",
    },
    {
      label: "Formularios enviados",
      value: formSubmits,
      icon: FormInput,
      bar: "bg-lime-strong",
      iconClass: "bg-lime-strong/10 text-lime-strong",
    },
    {
      label: "Pedidos",
      value: orders,
      icon: ShoppingBag,
      bar: "bg-lime",
      iconClass: "bg-lime/20 text-forest",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between rounded-xl border border-ink/10 bg-paper-2/60 px-4 py-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
            Conversión global
          </p>
          <p className="mt-0.5 text-xs text-muted">Visita → pedido</p>
        </div>
        <span className="font-display text-2xl tracking-tight tabular-nums">
          {overall}%
        </span>
      </div>

      <div className="space-y-4">
        {rows.map((row, index) => {
          const Icon = row.icon;
          const width = pct(row.value);
          const prev = index > 0 ? rows[index - 1].value : row.value;
          const stepRate =
            index > 0 && prev > 0
              ? Math.round((row.value / prev) * 100)
              : null;

          return (
            <div key={row.label}>
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-lg",
                      row.iconClass,
                    )}
                  >
                    <Icon className="size-3.5" />
                  </span>
                  <span className="truncate text-xs text-ink/70">{row.label}</span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="text-sm font-semibold tabular-nums text-ink">
                    {row.value.toLocaleString("es-CO")}
                  </span>
                  <span className="w-9 text-right text-[10px] tabular-nums text-muted">
                    {width}%
                  </span>
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-ink/6">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-700",
                    row.bar,
                  )}
                  style={{
                    width: `${Math.min(100, Math.max(width, row.value > 0 ? 3 : 0))}%`,
                  }}
                />
              </div>
              {stepRate !== null ? (
                <p className="mt-1 flex items-center gap-1 text-[10px] text-muted">
                  <ArrowDownRight className="size-3" />
                  {stepRate}% de {rows[index - 1].label.toLowerCase()}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>

      <p className="pt-1 text-[11px] leading-relaxed text-muted">
        La conversión se mide contra visitas únicas de página. Los pedidos se
        registran aunque el evento de envío falle.
      </p>
    </div>
  );
}