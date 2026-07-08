import { Eye, ExternalLink, Plus, Settings2, Trash2, Undo2 } from "lucide-react";
import { useState } from "react";
import type { AppData, HabitTemplate, Task, TaskCategory } from "../types";
import { getMonthDays, toDateKey } from "../lib/date";
import { completionPercent } from "../lib/metrics";
import { categoryMeta, getHiddenDefaultTasks } from "../lib/tasks";
import { getRecord } from "../lib/storage";

type MonthlyReviewProps = {
  data: AppData;
  monthDate: Date;
  onMonthDateChange: (date: Date) => void;
  onSelectDate: (dateKey: string) => void;
  onOpenDate: (dateKey: string) => void;
  onToggleTaskForDate: (dateKey: string, taskId: string) => void;
  onAddHabit: (template: Omit<HabitTemplate, "id">) => void;
  onDeleteHabit: (templateId: string) => void;
  onDeleteTask: (task: Pick<Task, "id" | "templateId">) => void;
  onRestoreTask: (taskId: string) => void;
  onRestoreAllTasks: () => void;
};

export function MonthlyReview({
  data,
  monthDate,
  onMonthDateChange,
  onSelectDate,
  onOpenDate,
  onToggleTaskForDate,
  onAddHabit,
  onDeleteHabit,
  onDeleteTask,
  onRestoreTask,
  onRestoreAllTasks,
}: MonthlyReviewProps) {
  const [manageRows, setManageRows] = useState(false);
  const days = getMonthDays(monthDate.getFullYear(), monthDate.getMonth());
  const monthLabel = monthDate.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const rowTasks = getRecord(data, toDateKey(days[0])).tasks;
  const hiddenDefaults = getHiddenDefaultTasks(data.settings);
  const summaries = rowTasks.map((task) => {
    const actual = days.filter((day) => findTaskForDay(data, toDateKey(day), task)?.completed).length;
    return { task, actual, progress: Math.round((actual / days.length) * 100) };
  });
  const ranked = [...summaries].sort((a, b) => b.progress - a.progress).slice(0, 10);

  return (
    <section className="space-y-4">
      <div className="panel p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-black text-[#003c3c]">Habit Tracker Grid</h2>
            <p className="text-sm text-slate-500">{monthLabel} - daily checks, target hours, timing, and calendar records are connected.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={manageRows ? "action-button" : "ghost-button"} onClick={() => setManageRows((value) => !value)}>
              <Settings2 size={16} />
              Manage rows
            </button>
            <button type="button" className="ghost-button" onClick={() => onMonthDateChange(new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1))}>
              Previous
            </button>
            <button type="button" className="ghost-button" onClick={() => onMonthDateChange(new Date())}>
              Current
            </button>
            <button type="button" className="ghost-button" onClick={() => onMonthDateChange(new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1))}>
              Next
            </button>
          </div>
        </div>
      </div>

      <HabitGridAddForm onAddHabit={onAddHabit} />

      {manageRows && hiddenDefaults.length > 0 ? (
        <section className="panel p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div>
              <h3 className="text-sm font-black uppercase text-[#003c3c]">Hidden default rows</h3>
              <p className="text-sm text-slate-500">Restore anything removed by mistake. Gym rows are automatically recovered on reload.</p>
            </div>
            <button type="button" className="ghost-button" onClick={onRestoreAllTasks}>
              <Undo2 size={16} />
              Restore all
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {hiddenDefaults.map((task) => (
              <button type="button" key={task.id} className="ghost-button" onClick={() => onRestoreTask(task.id)}>
                <Eye size={16} />
                {task.title}
              </button>
            ))}
          </div>
        </section>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <section className="panel overflow-hidden">
          <div className="panel-title flex items-center justify-between">
            <span>Habit Tracker Grid</span>
            <span>{rowTasks.length} rows</span>
          </div>
          <div className="overflow-x-auto p-4">
            <table className="min-w-[1220px] border-separate border-spacing-1 text-sm">
              <thead>
                <tr>
                  <th className="sticky left-0 z-20 w-64 bg-[#fffdf7] p-2 text-left text-xs uppercase text-slate-500">Habit / task</th>
                  <th className="w-24 p-2 text-left text-xs uppercase text-slate-500">Hours</th>
                  <th className="w-36 p-2 text-left text-xs uppercase text-slate-500">Timing</th>
                  {days.map((day) => (
                    <th className="text-center text-[11px] text-slate-500" key={toDateKey(day)}>
                      <button type="button" onClick={() => onSelectDate(toDateKey(day))} className="rounded px-1 hover:bg-[#effaf5]">
                        {day.getDate()}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rowTasks.map((task) => (
                  <tr key={task.id}>
                    <td className="sticky left-0 z-10 bg-[#fffdf7] p-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-black text-[#003c3c]">{task.title}</p>
                          <p className="text-[11px] font-bold text-slate-500">{categoryMeta.find((category) => category.id === task.category)?.shortLabel}</p>
                        </div>
                        {manageRows ? (
                          <button
                            type="button"
                            title={`Delete ${task.title}`}
                            aria-label={`Delete ${task.title}`}
                            className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            onClick={() => {
                              const confirmed = window.confirm(
                                task.templateId
                                  ? `Delete "${task.title}" from every day?`
                                  : `Hide default row "${task.title}" everywhere? You can restore it from Manage rows.`,
                              );
                              if (!confirmed) return;
                              if (task.templateId) onDeleteHabit(task.templateId);
                              else onDeleteTask(task);
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        ) : null}
                      </div>
                    </td>
                    <td className="bg-[#fffdf7] p-2 text-xs font-bold text-slate-600">{task.targetMinutes ? formatMinutes(task.targetMinutes) : "-"}</td>
                    <td className="bg-[#fffdf7] p-2 text-xs font-bold text-slate-600">
                      {task.scheduledTime ? `${task.scheduledTime} ` : ""}
                      {task.scheduleLabel || "-"}
                    </td>
                    {days.map((day) => {
                      const key = toDateKey(day);
                      const dayTask = findTaskForDay(data, key, task);
                      const complete = Boolean(dayTask?.completed);
                      return (
                        <td className="text-center" key={`${task.id}-${key}`}>
                          <button
                            type="button"
                            aria-label={`Toggle ${task.title} on ${key}`}
                            title={`${task.title} on ${key}. Click to toggle, double click to inspect day.`}
                            onClick={() => dayTask && onToggleTaskForDate(key, dayTask.id)}
                            onDoubleClick={() => onOpenDate(key)}
                            className={complete ? "monthly-cell monthly-cell-complete" : "monthly-cell text-slate-300"}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="space-y-4">
          <section className="panel overflow-hidden">
            <div className="panel-title">Analysis</div>
            <div className="space-y-3 p-4">
              <div className="rounded-md bg-[#effaf5] p-3">
                <p className="text-xs font-black uppercase text-[#005f4f]">Month average</p>
                <p className="text-3xl font-black text-[#003c3c]">
                  {Math.round(days.reduce((sum, day) => sum + completionPercent(getRecord(data, toDateKey(day))), 0) / days.length)}%
                </p>
              </div>
              {summaries.map(({ task, actual, progress }) => (
                <div key={task.id}>
                  <div className="mb-1 grid grid-cols-[1fr_auto] gap-2 text-xs font-bold text-slate-600">
                    <span>{task.title}</span>
                    <span>
                      {actual}/{days.length}
                    </span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
          <section className="panel overflow-hidden">
            <div className="panel-title">Top 10 Habits</div>
            <ol className="space-y-2 p-4 text-sm">
              {ranked.map(({ task, progress }, index) => (
                <li className="flex items-center justify-between gap-3" key={task.id}>
                  <span className="font-bold text-slate-700">
                    {index + 1}. {task.title}
                  </span>
                  <span className="rounded bg-[#effaf5] px-2 py-1 text-xs font-black text-[#005f4f]">{progress}%</span>
                </li>
              ))}
            </ol>
          </section>
          <button type="button" className="ghost-button w-full" onClick={() => onOpenDate(toDateKey(new Date()))}>
            <ExternalLink size={16} />
            Open today tracker
          </button>
        </aside>
      </div>
    </section>
  );
}

function HabitGridAddForm({ onAddHabit }: { onAddHabit: (template: Omit<HabitTemplate, "id">) => void }) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<TaskCategory>("project");
  const [targetMinutes, setTargetMinutes] = useState("");
  const [scheduledTime, setScheduledTime] = useState("");
  const [scheduleLabel, setScheduleLabel] = useState("");

  return (
    <form
      className="panel grid gap-3 p-4 md:grid-cols-[1fr_150px_140px_130px_1fr_auto] md:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        const cleanTitle = title.trim();
        if (!cleanTitle) return;
        onAddHabit({
          title: cleanTitle,
          category,
          targetMinutes: targetMinutes ? Number(targetMinutes) : undefined,
          scheduledTime: scheduledTime || undefined,
          scheduleLabel: scheduleLabel.trim() || undefined,
        });
        setTitle("");
        setTargetMinutes("");
        setScheduledTime("");
        setScheduleLabel("");
      }}
    >
      <label className="text-sm font-bold text-slate-600">
        Add habit/task
        <input value={title} onChange={(event) => setTitle(event.target.value)} className="field mt-1 w-full" placeholder="Meditation, revision, cardio..." />
      </label>
      <label className="text-sm font-bold text-slate-600">
        Category
        <select value={category} onChange={(event) => setCategory(event.target.value as TaskCategory)} className="field mt-1 w-full">
          {categoryMeta.map((item) => (
            <option value={item.id} key={item.id}>
              {item.shortLabel}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-bold text-slate-600">
        Minutes
        <input type="number" min="0" value={targetMinutes} onChange={(event) => setTargetMinutes(event.target.value)} className="field mt-1 w-full" placeholder="30" />
      </label>
      <label className="text-sm font-bold text-slate-600">
        Time
        <input type="time" value={scheduledTime} onChange={(event) => setScheduledTime(event.target.value)} className="field mt-1 w-full" />
      </label>
      <label className="text-sm font-bold text-slate-600">
        Timing
        <input value={scheduleLabel} onChange={(event) => setScheduleLabel(event.target.value)} className="field mt-1 w-full" placeholder="Morning / before sleep" />
      </label>
      <button type="submit" className="action-button">
        <Plus size={16} />
        Add
      </button>
    </form>
  );
}

function findTaskForDay(data: AppData, dateKey: string, rowTask: Task): Task | undefined {
  const record = getRecord(data, dateKey);
  if (rowTask.templateId) return record.tasks.find((task) => task.templateId === rowTask.templateId);
  return record.tasks.find((task) => task.id === rowTask.id);
}

function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const leftover = minutes % 60;
  return leftover ? `${hours}h ${leftover}m` : `${hours}h`;
}
