import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ReactNode } from "react";
import type { AppData } from "../types";
import { getMonthDays, getWeekDays, toDateKey } from "../lib/date";
import { categoryPercent, completionPercent, minutesCompleted } from "../lib/metrics";
import { categoryMeta } from "../lib/tasks";
import { getRecord } from "../lib/storage";

type AnalyticsPanelProps = {
  data: AppData;
  date: Date;
};

export function AnalyticsPanel({ data, date }: AnalyticsPanelProps) {
  const monthDays = getMonthDays(date.getFullYear(), date.getMonth());
  const daily = monthDays.map((day) => {
    const record = getRecord(data, toDateKey(day));
    return {
      day: String(day.getDate()),
      Progress: completionPercent(record),
      UPSC: minutesCompleted(record, "upsc") / 60,
      "AI/ML": minutesCompleted(record, "aiml") / 60,
      Supplements: categoryPercent(record, "supplements"),
      Gym: categoryPercent(record, "gym"),
    };
  });
  const weekly = getWeekDays(date).map((day) => {
    const record = getRecord(data, toDateKey(day));
    return {
      name: day.toLocaleDateString(undefined, { weekday: "short" }),
      Progress: completionPercent(record),
    };
  });
  const selectedRecord = getRecord(data, toDateKey(date));
  const categoryBreakdown = categoryMeta.map((category) => ({
    name: category.shortLabel,
    value: categoryPercent(selectedRecord, category.id),
    color: category.color,
  }));

  return (
    <section className="grid gap-4 xl:grid-cols-2">
      <ChartCard title="Daily Progress">
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={daily}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="day" tickLine={false} axisLine={false} />
            <YAxis tickLine={false} axisLine={false} />
            <Tooltip />
            <Bar dataKey="Progress" fill="#003c3c" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Weekly Progress">
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={weekly}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="name" tickLine={false} axisLine={false} />
            <YAxis tickLine={false} axisLine={false} />
            <Tooltip />
            <Bar dataKey="Progress" fill="#005f4f" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Category Breakdown">
        <ResponsiveContainer width="100%" height={280}>
          <PieChart>
            <Pie data={categoryBreakdown} dataKey="value" nameKey="name" innerRadius={62} outerRadius={100} paddingAngle={2}>
              {categoryBreakdown.map((item) => (
                <Cell key={item.name} fill={item.color} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="UPSC vs AI/ML Hours">
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={daily}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="day" tickLine={false} axisLine={false} />
            <YAxis tickLine={false} axisLine={false} />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="UPSC" stroke="#003c3c" strokeWidth={3} dot={false} />
            <Line type="monotone" dataKey="AI/ML" stroke="#22c55e" strokeWidth={3} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Supplements Consistency">
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={daily}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="day" tickLine={false} axisLine={false} />
            <YAxis tickLine={false} axisLine={false} />
            <Tooltip />
            <Line type="monotone" dataKey="Supplements" stroke="#ca8a04" strokeWidth={3} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Gym Consistency">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={daily}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="day" tickLine={false} axisLine={false} />
            <YAxis tickLine={false} axisLine={false} />
            <Tooltip />
            <Bar dataKey="Gym" fill="#16a34a" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </section>
  );
}

function ChartCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel overflow-hidden">
      <div className="panel-title">{title}</div>
      <div className="p-4">{children}</div>
    </section>
  );
}
