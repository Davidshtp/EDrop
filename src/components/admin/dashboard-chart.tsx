"use client";

import { cn } from "@/lib/utils";

interface DashboardChartProps {
  data: { label: string; visits: number; orders: number }[];
}

const W = 720;
const H = 200;
const PAD = 10;

export function DashboardChart({ data }: DashboardChartProps) {
  const max = Math.max(
    1,
    ...data.map((point) => Math.max(point.visits, point.orders)),
  );

  if (data.length === 0) {
    return (
      <div className="grid h-44 place-items-center text-xs text-muted">
        Sin datos en este rango.
      </div>
    );
  }

  const labelStep =
    data.length > 60 ? 15 : data.length > 30 ? 7 : data.length > 10 ? 2 : 1;

  if (data.length > 7) {
    return (
      <LineChart data={data} max={max} labelStep={labelStep} />
    );
  }

  return <BarChart data={data} max={max} labelStep={labelStep} />;
}

function Legend() {
  return (
    <div className="mb-4 flex items-center gap-4 text-[11px] font-medium text-muted">
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-sm bg-lime-strong" /> Visitas únicas
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-sm bg-ink" /> Pedidos
      </span>
    </div>
  );
}

function Labels({
  data,
  labelStep,
}: {
  data: DashboardChartProps["data"];
  labelStep: number;
}) {
  return (
    <div className="mt-2 flex gap-1 pl-8">
      {data.map((point, index) => (
        <span
          key={point.label + index}
          className="min-w-[10px] flex-1 whitespace-nowrap text-center text-[9px] text-muted/70"
        >
          {index % labelStep === 0 || index === data.length - 1
            ? point.label
            : ""}
        </span>
      ))}
    </div>
  );
}

function BarChart({
  data,
  max,
  labelStep,
}: {
  data: DashboardChartProps["data"];
  max: number;
  labelStep: number;
}) {
  const ticks = [1, 0.75, 0.5, 0.25, 0];
  return (
    <div>
      <Legend />
      <div className="relative h-48">
        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
          {ticks.map((tick) => (
            <div key={tick} className="flex items-center gap-2">
              <span className="w-6 shrink-0 text-right text-[9px] tabular-nums text-muted/60">
                {Math.round(max * tick)}
              </span>
              <span className="h-px flex-1 bg-ink/6" />
            </div>
          ))}
        </div>
        <div className="no-scrollbar relative flex h-full items-end gap-1 overflow-x-auto pl-8">
          {data.map((point, index) => (
            <div
              key={point.label + index}
              className="group relative flex h-full min-w-[10px] flex-1 items-end justify-center"
            >
              <div className="pointer-events-none absolute -top-1 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-[10px] text-paper shadow-lift group-hover:block">
                <span className="font-semibold">{point.label}</span>
                <span className="ml-2 text-lime">{point.visits} visitas</span>
                <span className="ml-2">{point.orders} pedidos</span>
              </div>
              <div className="flex h-full w-full items-end justify-center gap-[2px]">
                <div
                  className="w-1/2 max-w-4 rounded-t-sm bg-lime-strong/80 transition-colors group-hover:bg-lime-strong"
                  style={{ height: `${Math.max(2, (point.visits / max) * 100)}%` }}
                />
                <div
                  className={cn(
                    "w-1/2 max-w-4 rounded-t-sm bg-ink/85 transition-colors group-hover:bg-ink",
                    point.orders === 0 && "bg-ink/15",
                  )}
                  style={{ height: `${Math.max(2, (point.orders / max) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
      <Labels data={data} labelStep={labelStep} />
    </div>
  );
}

function LineChart({
  data,
  max,
  labelStep,
}: {
  data: DashboardChartProps["data"];
  max: number;
  labelStep: number;
}) {
  const n = data.length;
  const x = (index: number) =>
    n === 1 ? W / 2 : PAD + (index / (n - 1)) * (W - PAD * 2);
  const y = (value: number) =>
    H - PAD - (value / max) * (H - PAD * 2);

  const visitsLine = data
    .map((point, index) => `${x(index)},${y(point.visits)}`)
    .join(" ");
  const ordersLine = data
    .map((point, index) => `${x(index)},${y(point.orders)}`)
    .join(" ");
  const visitsArea = `M ${x(0)},${H - PAD} L ${data
    .map((point, index) => `${x(index)},${y(point.visits)}`)
    .join(" L ")} L ${x(n - 1)},${H - PAD} Z`;

  const ticks = [1, 0.75, 0.5, 0.25, 0];

  return (
    <div>
      <Legend />
      <div className="relative h-48 pl-8">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex w-6 flex-col justify-between py-2">
          {ticks.map((tick) => (
            <span
              key={tick}
              className="text-right text-[9px] tabular-nums text-muted/60"
            >
              {Math.round(max * tick)}
            </span>
          ))}
        </div>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="h-full w-full overflow-visible"
        >
          {ticks.map((tick) => {
            const yy = H - PAD - tick * (H - PAD * 2);
            return (
              <line
                key={tick}
                x1={PAD}
                x2={W - PAD}
                y1={yy}
                y2={yy}
                stroke="currentColor"
                className="text-ink/6"
                strokeWidth={1}
              />
            );
          })}
          <path d={visitsArea} className="fill-lime-strong/10" />
          <polyline
            points={visitsLine}
            fill="none"
            stroke="currentColor"
            className="text-lime-strong"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <polyline
            points={ordersLine}
            fill="none"
            stroke="currentColor"
            className="text-ink"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {data.map((point, index) => (
            <g key={point.label + index}>
              <circle cx={x(index)} cy={y(point.visits)} r={2.5} className="fill-lime-strong">
                <title>{`${point.label}: ${point.visits} visitas`}</title>
              </circle>
              <circle cx={x(index)} cy={y(point.orders)} r={2.5} className="fill-ink">
                <title>{`${point.label}: ${point.orders} pedidos`}</title>
              </circle>
            </g>
          ))}
        </svg>
      </div>
      <div className="relative mt-2 h-4 min-w-0 overflow-hidden pl-8">
        {data.map((point, index) => {
          const show = index % labelStep === 0 || index === data.length - 1;
          if (!show) return null;
          const left =
            data.length === 1 ? 50 : (index / (data.length - 1)) * 100;
          return (
            <span
              key={point.label + index}
              className="absolute -translate-x-1/2 whitespace-nowrap text-[9px] text-muted/70"
              style={{ left: `${left}%` }}
            >
              {point.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}