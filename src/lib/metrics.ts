import type { DailyRecord, Task, TaskCategory } from "../types";
import { addDays, getMonthDays, getWeekDays, parseDateKey, toDateKey } from "./date";
import { categoryMeta } from "./tasks";

export function completedWeight(tasks: Task[]): number {
  return tasks.reduce((sum, task) => sum + (task.completed ? task.weight : 0), 0);
}

export function completionPercent(record?: DailyRecord): number {
  if (!record) return 0;
  return Math.min(100, Math.round(completedWeight(record.tasks)));
}

export function rawCounts(record?: DailyRecord) {
  const tasks = record?.tasks ?? [];
  const completed = tasks.filter((task) => task.completed).length;
  return { completed, left: Math.max(0, tasks.length - completed), total: tasks.length };
}

export function categoryPercent(record: DailyRecord | undefined, category: TaskCategory): number {
  if (!record) return 0;
  const tasks = record.tasks.filter((task) => task.category === category);
  const total = categoryMeta.find((item) => item.id === category)?.weight ?? 0;
  if (total === 0) return 0;
  const done = tasks.reduce((sum, task) => sum + (task.completed ? task.weight : 0), 0);
  return Math.min(100, Math.round((done / total) * 100));
}

export function minutesCompleted(record: DailyRecord | undefined, category: TaskCategory): number {
  if (!record) return 0;
  return record.tasks
    .filter((task) => task.category === category && task.completed)
    .reduce((sum, task) => sum + (task.actualMinutes ?? task.targetMinutes ?? 0), 0);
}

export function supplementDone(record: DailyRecord | undefined): number {
  return record?.tasks.filter((task) => task.category === "supplements" && task.completed).length ?? 0;
}

export function heatmapClass(percent: number): string {
  if (percent <= 0) return "heat-0";
  if (percent <= 15) return "heat-red-1";
  if (percent <= 29) return "heat-red-2";
  if (percent <= 44) return "heat-yellow-1";
  if (percent <= 59) return "heat-yellow-2";
  if (percent <= 79) return "heat-green-1";
  if (percent <= 94) return "heat-green-2";
  return "heat-green-3";
}

export function missionMessage(percent: number): string {
  if (percent === 100) return "Elite day completed. Full mission cleared.";
  if (percent >= 80) return "High-performance day.";
  if (percent >= 60) return "Solid day. Finish strong.";
  if (percent >= 30) return "Partial execution. Push one more block.";
  return "Recovery day. Restart tomorrow.";
}

export function averageForDates(records: Record<string, DailyRecord>, dates: Date[]): number {
  if (dates.length === 0) return 0;
  const total = dates.reduce((sum, date) => sum + completionPercent(records[toDateKey(date)]), 0);
  return Math.round(total / dates.length);
}

export function currentStreak(records: Record<string, DailyRecord>, fromDate = new Date()): number {
  let streak = 0;
  for (let cursor = new Date(fromDate); ; cursor = addDays(cursor, -1)) {
    const percent = completionPercent(records[toDateKey(cursor)]);
    if (percent < 80) break;
    streak += 1;
  }
  return streak;
}

export function bestStreak(records: Record<string, DailyRecord>): number {
  const keys = Object.keys(records).sort();
  let best = 0;
  let current = 0;
  let previous: Date | undefined;

  for (const key of keys) {
    const date = parseDateKey(key);
    const followsPrevious = previous ? toDateKey(addDays(previous, 1)) === key : true;
    if (completionPercent(records[key]) >= 80 && followsPrevious) {
      current += 1;
    } else if (completionPercent(records[key]) >= 80) {
      current = 1;
    } else {
      current = 0;
    }
    best = Math.max(best, current);
    previous = date;
  }
  return best;
}

export function weekAverage(records: Record<string, DailyRecord>, dateKey: string): number {
  return averageForDates(records, getWeekDays(parseDateKey(dateKey)));
}

export function monthAverage(records: Record<string, DailyRecord>, dateKey: string): number {
  const date = parseDateKey(dateKey);
  return averageForDates(records, getMonthDays(date.getFullYear(), date.getMonth()));
}
