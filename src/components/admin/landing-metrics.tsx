import type { LandingPerformance } from "@/lib/api/dashboard";

export function LandingMetrics({ perf }: { perf: LandingPerformance }) {
  const metrics = [
    { label: "Visitas", value: perf.visits },
    { label: "Iniciaron", value: perf.starts },
    { label: "Enviaron", value: perf.submits },
    { label: "Pedidos", value: perf.orders },
    { label: "Conversión", value: `${perf.conversion.toFixed(1)}%` },
  ];

  return (
    <div className="mt-3 flex flex-wrap gap-1.5">
      {metrics.map((metric) => (
        <span
          key={metric.label}
          className="inline-flex items-center gap-1.5 rounded-lg border border-ink/10 bg-paper-2/60 px-2 py-1 text-[10px] text-muted"
        >
          <span className="font-semibold text-ink tabular-nums">
            {metric.value}
          </span>
          {metric.label}
        </span>
      ))}
    </div>
  );
}