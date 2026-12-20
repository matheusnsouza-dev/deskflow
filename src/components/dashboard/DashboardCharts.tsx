"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTheme } from "@/components/ThemeProvider";

export interface ChartDatum {
  name: string;
  value: number;
  color: string;
}

interface DashboardChartsProps {
  statusData: ChartDatum[];
  priorityData: ChartDatum[];
  categoryData: ChartDatum[];
}

interface TooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  payload?: ChartDatum;
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  const title = label ?? item.payload?.name ?? item.name ?? "";
  const count = item.value ?? 0;
  const dotColor = item.payload?.color ?? item.color ?? "#6366f1";

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs shadow-lg shadow-slate-950/15 dark:shadow-black/50">
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: dotColor }}
        />
        <span className="font-medium text-[var(--fg-muted)]">{title}:</span>
        <span className="font-semibold text-[var(--fg)]">
          {count} {count === 1 ? "chamado" : "chamados"}
        </span>
      </div>
    </div>
  );
}

export function DashboardCharts({
  statusData,
  priorityData,
  categoryData,
}: DashboardChartsProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const axisColor = isDark ? "#94a3b8" : "#64748b";
  const gridColor = isDark ? "rgba(148,163,184,0.12)" : "rgba(15,23,42,0.08)";

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Status BarChart */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-5">
        <h3 className="mb-1 text-sm font-semibold text-[var(--fg)]">
          Chamados por Status
        </h3>
        <p className="mb-4 text-xs text-[var(--fg-muted)]">
          Distribuição atual da fila de atendimento
        </p>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={statusData}
              margin={{ top: 4, right: 8, left: -24, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={gridColor}
                vertical={false}
              />
              <XAxis
                dataKey="name"
                tick={{ fill: axisColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: axisColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={<ChartTooltip />}
                cursor={{ fill: isDark ? "rgba(99,102,241,0.08)" : "rgba(99,102,241,0.06)" }}
              />
              <Bar dataKey="value" name="Chamados" radius={[6, 6, 0, 0]} maxBarSize={42}>
                {statusData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Priority Donut */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-3">
        <h3 className="mb-1 text-sm font-semibold text-[var(--fg)]">
          Por Prioridade
        </h3>
        <p className="mb-4 text-xs text-[var(--fg-muted)]">
          Proporção por criticidade
        </p>
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={priorityData.filter((d) => d.value > 0)}
                dataKey="value"
                nameKey="name"
                innerRadius={44}
                outerRadius={68}
                paddingAngle={3}
                stroke="none"
              >
                {priorityData
                  .filter((d) => d.value > 0)
                  .map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
              </Pie>
              <Tooltip content={<ChartTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
          {priorityData.map((item) => (
            <div
              key={item.name}
              className="flex items-center justify-between text-xs"
            >
              <span className="flex items-center gap-1.5 text-[var(--fg-muted)]">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                {item.name}
              </span>
              <span className="font-semibold text-[var(--fg)]">
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Category Horizontal BarChart */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-4">
        <h3 className="mb-1 text-sm font-semibold text-[var(--fg)]">
          Por Categoria
        </h3>
        <p className="mb-4 text-xs text-[var(--fg-muted)]">
          Áreas com maior volume de solicitações
        </p>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={categoryData}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 16, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={gridColor}
                horizontal={false}
              />
              <XAxis
                type="number"
                allowDecimals={false}
                tick={{ fill: axisColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={96}
                tick={{ fill: axisColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={<ChartTooltip />}
                cursor={{ fill: isDark ? "rgba(59,130,246,0.08)" : "rgba(59,130,246,0.06)" }}
              />
              <Bar dataKey="value" name="Chamados" radius={[0, 6, 6, 0]} maxBarSize={22}>
                {categoryData.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
