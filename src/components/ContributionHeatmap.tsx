import type { AppData } from "../types";
import { formatShortDate, getYearDays, toDateKey } from "../lib/date";
import { completionPercent, heatmapClass, minutesCompleted, rawCounts, supplementDone } from "../lib/metrics";
import { getRecord } from "../lib/storage";

type ContributionHeatmapProps = {
  data: AppData;
  year: number;
  onSelectDate: (dateKey: string) => void;
};

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function ContributionHeatmap({ data, year, onSelectDate }: ContributionHeatmapProps) {
  const days = getYearDays(year);
  const leadingBlanks: Array<Date | null> = Array(days[0].getDay()).fill(null);
  const paddedDays: Array<Date | null> = [...leadingBlanks, ...days];
  const weekCount = Math.ceil(paddedDays.length / 7);
  const weeks = Array.from({ length: weekCount }, (_, weekIndex) => paddedDays.slice(weekIndex * 7, weekIndex * 7 + 7));
  const monthColumns = monthNames.map((name, monthIndex) => {
    const firstDayIndex = paddedDays.findIndex((day) => day?.getMonth() === monthIndex && day.getDate() === 1);
    return { name, column: Math.max(0, Math.floor(firstDayIndex / 7)) };
  });

  return (
    <section className="panel overflow-hidden">
      <div className="panel-title flex items-center justify-between">
        <span>Consistency Heatmap</span>
        <span>{year}</span>
      </div>
      <div className="overflow-x-auto p-4">
        <div className="min-w-[760px]">
          <div className="relative mb-2 ml-9 h-4 text-[11px] font-bold text-slate-500">
            {monthColumns.map((month) => (
              <span key={month.name} className="absolute" style={{ left: month.column * 15 }}>
                {month.name}
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <div className="grid grid-rows-7 gap-1 text-[11px] font-bold text-slate-500">
              <span />
              <span>Mon</span>
              <span />
              <span>Wed</span>
              <span />
              <span>Fri</span>
              <span />
            </div>
            <div className="flex gap-1">
              {weeks.map((week, weekIndex) => (
                <div className="grid grid-rows-7 gap-1" key={weekIndex}>
                  {Array.from({ length: 7 }, (_, dayIndex) => {
                    const day = week[dayIndex];
                    if (!day) return <span className="heat-cell opacity-0" key={dayIndex} />;
                    const key = toDateKey(day);
                    const record = getRecord(data, key);
                    const percent = completionPercent(record);
                    const counts = rawCounts(record);
                    const title = `${formatShortDate(key)} - ${percent}% - ${counts.completed} done / ${counts.left} missed - UPSC ${minutesCompleted(record, "upsc")} min - AI/ML ${minutesCompleted(record, "aiml")} min - Supplements ${supplementDone(record)}`;
                    return (
                      <button
                        type="button"
                        aria-label={title}
                        title={title}
                        className={`heat-cell ${heatmapClass(percent)}`}
                        key={key}
                        onClick={() => onSelectDate(key)}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-4 text-xs text-slate-500">
            <span>Click a square to inspect or edit that day</span>
            <div className="flex items-center gap-2">
              <span>Less</span>
              {["heat-0", "heat-red-1", "heat-red-2", "heat-yellow-1", "heat-yellow-2", "heat-green-1", "heat-green-2", "heat-green-3"].map(
                (item) => (
                  <span className={`heat-cell ${item}`} key={item} />
                ),
              )}
              <span>More</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
