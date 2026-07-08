import { useState } from "react";
import { Check, Filter, Plus, Trash2 } from "lucide-react";
import type { DailyRecord, HabitTemplate, Task, TaskCategory } from "../types";
import { categoryMeta } from "../lib/tasks";
import { categoryPercent } from "../lib/metrics";

type TaskChecklistProps = {
  record: DailyRecord;
  filter: TaskCategory | "all";
  onFilterChange: (category: TaskCategory | "all") => void;
  onToggleTask: (taskId: string) => void;
  onMinutesChange: (taskId: string, minutes: number | undefined) => void;
  onAddCustomTask: (template: Omit<HabitTemplate, "id">) => void;
  onDeleteTask: (taskId: string) => void;
};

export function TaskChecklist({
  record,
  filter,
  onFilterChange,
  onToggleTask,
  onMinutesChange,
  onAddCustomTask,
  onDeleteTask,
}: TaskChecklistProps) {
  const visibleCategories = filter === "all" ? categoryMeta : categoryMeta.filter((category) => category.id === filter);

  return (
    <div className="space-y-4">
      <div className="panel p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-xl font-black text-[#003c3c]">Today&apos;s Execution</h2>
            <p className="text-sm text-slate-500">Click blocks as they are cleared. Added habits sync into calendar, week, month, and analytics.</p>
          </div>
          <label className="flex items-center gap-2 text-sm font-bold text-slate-600">
            <Filter size={16} />
            <select value={filter} onChange={(event) => onFilterChange(event.target.value as TaskCategory | "all")} className="field">
              <option value="all">All categories</option>
              {categoryMeta.map((category) => (
                <option value={category.id} key={category.id}>
                  {category.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <CustomTaskForm onAddCustomTask={onAddCustomTask} />

      {visibleCategories.map((category) => {
        const tasks = record.tasks.filter((task) => task.category === category.id);
        if (tasks.length === 0) return null;
        const percent = categoryPercent(record, category.id);
        return (
          <section className="panel overflow-hidden" key={category.id}>
            <div className="panel-title flex items-center justify-between gap-3">
              <span>{category.label}</span>
              <span>{percent}%</span>
            </div>
            <div className="p-4">
              <div className="progress-track mb-4">
                <div className="progress-fill" style={{ width: `${percent}%`, backgroundColor: category.color }} />
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {tasks.map((task) => (
                  <TaskTile
                    key={task.id}
                    task={task}
                    onToggleTask={onToggleTask}
                    onMinutesChange={onMinutesChange}
                    onDeleteTask={onDeleteTask}
                  />
                ))}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}

function TaskTile({
  task,
  onToggleTask,
  onMinutesChange,
  onDeleteTask,
}: {
  task: Task;
  onToggleTask: (taskId: string) => void;
  onMinutesChange: (taskId: string, minutes: number | undefined) => void;
  onDeleteTask: (taskId: string) => void;
}) {
  return (
    <div className={task.completed ? "check-tile check-tile-complete" : "check-tile"}>
      <button type="button" onClick={() => onToggleTask(task.id)} className="check-box" aria-label={`Toggle ${task.title}`}>
        {task.completed ? <Check size={14} strokeWidth={3} /> : null}
      </button>
      <div className="min-w-0 flex-1">
        <button type="button" onClick={() => onToggleTask(task.id)} className="block w-full text-left">
          <span className="block text-sm font-bold text-slate-800">{task.title}</span>
          <span className="mt-1 block text-xs text-slate-500">
            Weight {task.weight.toFixed(1)}%
            {task.targetMinutes ? ` - Target ${formatMinutes(task.targetMinutes)}` : ""}
            {task.scheduledTime ? ` - ${task.scheduledTime}` : ""}
            {task.scheduleLabel ? ` - ${task.scheduleLabel}` : ""}
          </span>
        </button>
        {task.targetMinutes ? (
          <label className="mt-3 flex items-center gap-2 text-xs font-bold text-slate-500">
            Actual
            <input
              type="number"
              min="0"
              value={task.actualMinutes ?? ""}
              onChange={(event) => {
                const value = event.target.value;
                onMinutesChange(task.id, value === "" ? undefined : Number(value));
              }}
              className="field h-8 min-h-8 w-24 px-2 py-1"
              placeholder={`${task.targetMinutes}`}
            />
            min
          </label>
        ) : null}
      </div>
      {task.custom ? (
        <button type="button" title={`Delete ${task.title}`} className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600" onClick={() => onDeleteTask(task.id)}>
          <Trash2 size={16} />
        </button>
      ) : null}
    </div>
  );
}

function CustomTaskForm({ onAddCustomTask }: { onAddCustomTask: (template: Omit<HabitTemplate, "id">) => void }) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<TaskCategory>("project");
  const [targetMinutes, setTargetMinutes] = useState("");
  const [scheduledTime, setScheduledTime] = useState("");
  const [scheduleLabel, setScheduleLabel] = useState("");

  return (
    <form
      className="panel flex flex-col gap-3 p-4 md:flex-row md:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        const cleanTitle = title.trim();
        if (!cleanTitle) return;
        onAddCustomTask({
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
      <label className="min-w-52 flex-1 text-sm font-bold text-slate-600">
        Add connected habit/task
        <input value={title} onChange={(event) => setTitle(event.target.value)} className="field mt-1 w-full" placeholder="One extra mission item" />
      </label>
      <label className="text-sm font-bold text-slate-600">
        Category
        <select value={category} onChange={(event) => setCategory(event.target.value as TaskCategory)} className="field mt-1 w-full md:w-44">
          {categoryMeta.map((item) => (
            <option value={item.id} key={item.id}>
              {item.shortLabel}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-bold text-slate-600">
        Target minutes
        <input
          type="number"
          min="0"
          value={targetMinutes}
          onChange={(event) => setTargetMinutes(event.target.value)}
          className="field mt-1 w-full md:w-32"
          placeholder="60"
        />
      </label>
      <label className="text-sm font-bold text-slate-600">
        Time
        <input type="time" value={scheduledTime} onChange={(event) => setScheduledTime(event.target.value)} className="field mt-1 w-full md:w-32" />
      </label>
      <label className="min-w-40 flex-1 text-sm font-bold text-slate-600">
        Timing
        <input
          value={scheduleLabel}
          onChange={(event) => setScheduleLabel(event.target.value)}
          className="field mt-1 w-full"
          placeholder="Before sleep"
        />
      </label>
      <button type="submit" className="action-button">
        <Plus size={16} />
        Add
      </button>
    </form>
  );
}

function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const leftover = minutes % 60;
  return leftover ? `${hours}h ${leftover}m` : `${hours}h`;
}
