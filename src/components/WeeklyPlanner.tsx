import { ChevronLeft, ChevronRight, LocateFixed } from "lucide-react";
import type { AppData } from "../types";
import { formatShortDate, getWeekDays, toDateKey } from "../lib/date";
import { categoryPercent, completionPercent, rawCounts } from "../lib/metrics";
import { categoryMeta } from "../lib/tasks";
import { getRecord } from "../lib/storage";
import { ProgressRing } from "./ProgressRing";

type WeeklyPlannerProps = {
  data: AppData;
  weekDate: Date;
  onWeekDateChange: (date: Date) => void;
  onSelectDate: (dateKey: string) => void;
};

export function WeeklyPlanner({ data, weekDate, onWeekDateChange, onSelectDate }: WeeklyPlannerProps) {
  const days = getWeekDays(weekDate);

  return (
    <section className="space-y-4">
      <div className="panel p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-black text-[#003c3c]">Weekly War Room</h2>
            <p className="text-sm text-slate-500">
              {formatShortDate(toDateKey(days[0]))} - {formatShortDate(toDateKey(days[6]))}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="ghost-button" onClick={() => onWeekDateChange(new Date(weekDate.getTime() - 7 * 24 * 60 * 60 * 1000))}>
              <ChevronLeft size={16} />
              Previous week
            </button>
            <button type="button" className="ghost-button" onClick={() => onWeekDateChange(new Date())}>
              <LocateFixed size={16} />
              Current week
            </button>
            <button type="button" className="ghost-button" onClick={() => onWeekDateChange(new Date(weekDate.getTime() + 7 * 24 * 60 * 60 * 1000))}>
              Next week
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-7 md:grid-cols-2">
        {days.map((day) => {
          const key = toDateKey(day);
          const record = getRecord(data, key);
          const percent = completionPercent(record);
          const counts = rawCounts(record);
          return (
            <button type="button" className="panel overflow-hidden text-left transition hover:-translate-y-0.5 hover:shadow-md" key={key} onClick={() => onSelectDate(key)}>
              <div className="panel-title text-center">
                {day.toLocaleDateString(undefined, { weekday: "long" })}
                <span className="block text-[11px] font-medium normal-case">{formatShortDate(key)}</span>
              </div>
              <div className="space-y-4 p-4">
                <div className="flex justify-center">
                  <ProgressRing value={percent} size={92} stroke={10} label="Daily" />
                </div>
                <div className="grid grid-cols-2 gap-2 text-center text-xs font-bold">
                  <span className="rounded bg-[#effaf5] p-2 text-[#005f4f]">{counts.completed} completed</span>
                  <span className="rounded bg-slate-100 p-2 text-slate-600">{counts.left} left</span>
                </div>
                <div className="space-y-2">
                  {categoryMeta.slice(0, 5).map((category) => (
                    <div key={category.id}>
                      <div className="mb-1 flex justify-between text-[11px] font-bold text-slate-500">
                        <span>{category.shortLabel}</span>
                        <span>{categoryPercent(record, category.id)}%</span>
                      </div>
                      <div className="progress-track h-1.5">
                        <div className="progress-fill" style={{ width: `${categoryPercent(record, category.id)}%`, backgroundColor: category.color }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
