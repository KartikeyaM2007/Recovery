import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Dumbbell,
  Flame,
  Grid3X3,
  LayoutDashboard,
  Moon,
  Settings,
  ShieldCheck,
  Target,
} from "lucide-react";
import type { AppData, DailyRecord, TaskCategory } from "./types";
import { AnalyticsPanel } from "./components/AnalyticsPanel";
import { ContributionHeatmap } from "./components/ContributionHeatmap";
import { MonthlyReview } from "./components/MonthlyReview";
import { ProgressRing } from "./components/ProgressRing";
import { SettingsPanel } from "./components/SettingsPanel";
import { StatCard } from "./components/StatCard";
import { TaskChecklist } from "./components/TaskChecklist";
import { WeeklyPlanner } from "./components/WeeklyPlanner";
import { formatLongDate, getMonthDays, getWeekDays, parseDateKey, toDateKey } from "./lib/date";
import {
  bestStreak,
  categoryPercent,
  completionPercent,
  currentStreak,
  minutesCompleted,
  missionMessage,
  monthAverage,
  rawCounts,
  weekAverage,
} from "./lib/metrics";
import { categoryMeta, createHabitTemplate } from "./lib/tasks";
import { clearStoredData, emptyData, getRecord, loadData, saveData, validateImport } from "./lib/storage";

type TabId = "dashboard" | "today" | "calendar" | "heatmap" | "week" | "month" | "analytics" | "settings";

const tabs = [
  { id: "month", label: "Habit Grid", icon: BarChart3 },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "today", label: "Today", icon: ClipboardCheck },
  { id: "dashboard", label: "Stats", icon: LayoutDashboard },
  { id: "heatmap", label: "Heatmap", icon: Grid3X3 },
  { id: "week", label: "Week", icon: CalendarDays },
  { id: "analytics", label: "Analytics", icon: Activity },
  { id: "settings", label: "Settings", icon: Settings },
] satisfies Array<{ id: TabId; label: string; icon: typeof LayoutDashboard }>;

const AUTO_RESTORE_TASK_IDS = new Set(["gym-1", "gym-2", "gym-3"]);

function App() {
  const [data, setData] = useState<AppData>(() => loadData());
  const [activeTab, setActiveTab] = useState<TabId>("month");
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(new Date()));
  const [weekDate, setWeekDate] = useState(() => new Date());
  const [monthDate, setMonthDate] = useState(() => new Date());
  const [categoryFilter, setCategoryFilter] = useState<TaskCategory | "all">("all");

  useEffect(() => {
    saveData(data);
  }, [data]);

  useEffect(() => {
    const deletedTaskIds = data.settings.deletedTaskIds ?? [];
    if (!deletedTaskIds.some((taskId) => AUTO_RESTORE_TASK_IDS.has(taskId))) return;
    setData((current) => ({
      ...current,
      settings: {
        ...current.settings,
        deletedTaskIds: (current.settings.deletedTaskIds ?? []).filter((taskId) => !AUTO_RESTORE_TASK_IDS.has(taskId)),
      },
    }));
  }, [data.settings.deletedTaskIds]);

  const selectedRecord = useMemo(() => getRecord(data, selectedDate), [data, selectedDate]);
  const selectedPercent = completionPercent(selectedRecord);

  function commitRecord(record: DailyRecord) {
    setData((current) => ({
      ...current,
      records: {
        ...current.records,
        [record.date]: record,
      },
    }));
  }

  function selectDate(dateKey: string, tab?: TabId) {
    setSelectedDate(dateKey);
    setWeekDate(parseDateKey(dateKey));
    setMonthDate(parseDateKey(dateKey));
    if (tab) setActiveTab(tab);
  }

  function toggleTask(taskId: string) {
    const updated: DailyRecord = {
      ...selectedRecord,
      tasks: selectedRecord.tasks.map((task) =>
        task.id === taskId
          ? {
              ...task,
              completed: !task.completed,
              completedAt: !task.completed ? new Date().toISOString() : undefined,
            }
          : task,
      ),
    };
    commitRecord(updated);
  }

  function updateTaskMinutes(taskId: string, minutes: number | undefined) {
    commitRecord({
      ...selectedRecord,
      tasks: selectedRecord.tasks.map((task) => (task.id === taskId ? { ...task, actualMinutes: minutes } : task)),
    });
  }

  function upsertRecord(dateKey: string, updater: (record: DailyRecord) => DailyRecord) {
    setData((current) => {
      const baseRecord = getRecord(current, dateKey);
      const updatedRecord = updater(baseRecord);
      return {
        ...current,
        records: {
          ...current.records,
          [dateKey]: updatedRecord,
        },
      };
    });
  }

  function toggleTaskForDate(dateKey: string, taskId: string) {
    upsertRecord(dateKey, (record) => ({
      ...record,
      tasks: record.tasks.map((task) =>
        task.id === taskId
          ? {
              ...task,
              completed: !task.completed,
              completedAt: !task.completed ? new Date().toISOString() : undefined,
            }
          : task,
      ),
    }));
  }

  function addCustomTask(templateInput: Parameters<typeof createHabitTemplate>[0]) {
    const template = createHabitTemplate(templateInput);
    setData((current) => ({
      ...current,
      settings: {
        ...current.settings,
        habitTemplates: [...(current.settings.habitTemplates ?? []), template],
      },
    }));
  }

  function deleteTask(taskId: string) {
    const targetTask = selectedRecord.tasks.find((task) => task.id === taskId);
    deleteTaskEverywhere(targetTask ?? { id: taskId });
  }

  function deleteTaskEverywhere(targetTask: { id: string; templateId?: string }) {
    if (targetTask?.templateId) {
      setData((current) => ({
        ...current,
        settings: {
          ...current.settings,
          habitTemplates: (current.settings.habitTemplates ?? []).filter((template) => template.id !== targetTask.templateId),
        },
        records: Object.fromEntries(
          Object.entries(current.records).map(([dateKey, record]) => [
            dateKey,
            { ...record, tasks: record.tasks.filter((task) => task.templateId !== targetTask.templateId) },
          ]),
        ),
      }));
      return;
    }
    setData((current) => ({
      ...current,
      settings: {
        ...current.settings,
        deletedTaskIds: Array.from(new Set([...(current.settings.deletedTaskIds ?? []), targetTask.id])),
      },
      records: Object.fromEntries(
        Object.entries(current.records).map(([dateKey, record]) => [
          dateKey,
          { ...record, tasks: record.tasks.filter((task) => task.id !== targetTask.id) },
        ]),
      ),
    }));
  }

  function updateRecordMeta(patch: Partial<DailyRecord>) {
    commitRecord({ ...selectedRecord, ...patch });
  }

  function handleImport(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = validateImport(JSON.parse(String(reader.result)));
        if (!imported) {
          window.alert("That JSON does not look like a Recovery export.");
          return;
        }
        setData(imported);
      } catch {
        window.alert("Import failed. Please choose a valid JSON file.");
      }
    };
    reader.readAsText(file);
  }

  function resetAllData() {
    if (!window.confirm("Reset all Recovery data on this browser?")) return;
    clearStoredData();
    setData(emptyData());
    setSelectedDate(toDateKey(new Date()));
    setWeekDate(new Date());
    setMonthDate(new Date());
  }

  return (
    <div className="app-shell min-h-screen" data-theme={data.settings.theme}>
      <header className="app-header">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="eyebrow">Mission Control</p>
            <h1 className="brand-title">Recovery</h1>
            <p className="mt-1 text-sm text-slate-500">{formatLongDate(selectedDate)}</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="text-xs font-bold uppercase text-slate-500">
              Active day
              <input type="date" value={selectedDate} onChange={(event) => selectDate(event.target.value)} className="field mt-1 block" />
            </label>
            <div className="status-card">
              <div className="text-xs font-bold uppercase text-[#a4d4c5]">Status</div>
              <div className="text-sm font-black">{missionMessage(selectedPercent)}</div>
            </div>
          </div>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 pb-4">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                type="button"
                className={isActive ? "nav-tab nav-tab-active" : "nav-tab"}
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-5">
        {activeTab === "dashboard" ? (
          <Dashboard
            data={data}
            record={selectedRecord}
            selectedDate={selectedDate}
            onSelectDate={(dateKey) => selectDate(dateKey, "today")}
          />
        ) : null}

        {activeTab === "today" ? (
          <section className="grid gap-5 xl:grid-cols-[1fr_340px]">
            <TaskChecklist
              record={selectedRecord}
              filter={categoryFilter}
              onFilterChange={setCategoryFilter}
              onToggleTask={toggleTask}
              onMinutesChange={updateTaskMinutes}
              onAddCustomTask={addCustomTask}
              onDeleteTask={deleteTask}
            />
            <DailyNotes record={selectedRecord} onChange={updateRecordMeta} />
          </section>
        ) : null}

        {activeTab === "calendar" ? (
          <CalendarSection
            data={data}
            monthDate={monthDate}
            selectedDate={selectedDate}
            onMonthDateChange={setMonthDate}
            onSelectDate={(dateKey) => selectDate(dateKey)}
            onOpenDay={(dateKey) => selectDate(dateKey, "today")}
          />
        ) : null}

        {activeTab === "heatmap" ? <ContributionHeatmap data={data} year={parseDateKey(selectedDate).getFullYear()} onSelectDate={(dateKey) => selectDate(dateKey, "today")} /> : null}

        {activeTab === "week" ? (
          <WeeklyPlanner data={data} weekDate={weekDate} onWeekDateChange={setWeekDate} onSelectDate={(dateKey) => selectDate(dateKey, "today")} />
        ) : null}

        {activeTab === "month" ? (
          <MonthlyReview
            data={data}
            monthDate={monthDate}
            onMonthDateChange={setMonthDate}
            onSelectDate={(dateKey) => selectDate(dateKey, "calendar")}
            onOpenDate={(dateKey) => selectDate(dateKey, "today")}
            onToggleTaskForDate={toggleTaskForDate}
            onAddHabit={addCustomTask}
            onDeleteHabit={(templateId) => {
              setData((current) => ({
                ...current,
                settings: {
                  ...current.settings,
                  habitTemplates: (current.settings.habitTemplates ?? []).filter((template) => template.id !== templateId),
                },
                records: Object.fromEntries(
                  Object.entries(current.records).map(([dateKey, record]) => [
                    dateKey,
                    { ...record, tasks: record.tasks.filter((task) => task.templateId !== templateId) },
                  ]),
                ),
              }));
            }}
            onDeleteTask={deleteTaskEverywhere}
            onRestoreTask={(taskId) => {
              setData((current) => ({
                ...current,
                settings: {
                  ...current.settings,
                  deletedTaskIds: (current.settings.deletedTaskIds ?? []).filter((id) => id !== taskId),
                },
              }));
            }}
            onRestoreAllTasks={() => {
              setData((current) => ({
                ...current,
                settings: {
                  ...current.settings,
                  deletedTaskIds: [],
                },
              }));
            }}
          />
        ) : null}

        {activeTab === "analytics" ? <AnalyticsPanel data={data} date={parseDateKey(selectedDate)} /> : null}

        {activeTab === "settings" ? (
          <SettingsPanel
            data={data}
            settings={data.settings}
            onSettingsChange={(settings) => setData((current) => ({ ...current, settings }))}
            onImport={handleImport}
            onReset={resetAllData}
          />
        ) : null}
      </main>
    </div>
  );
}

function Dashboard({
  data,
  record,
  selectedDate,
  onSelectDate,
}: {
  data: AppData;
  record: DailyRecord;
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
}) {
  const percent = completionPercent(record);
  const counts = rawCounts(record);
  const selected = parseDateKey(selectedDate);
  const weekDays = getWeekDays(selected);
  const monthDays = getMonthDays(selected.getFullYear(), selected.getMonth());

  return (
    <section className="space-y-5">
      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <section className="panel overflow-hidden">
          <div className="panel-title">Today&apos;s Mission</div>
          <div className="grid gap-5 p-5 lg:grid-cols-[180px_1fr]">
            <div className="flex items-center justify-center">
              <ProgressRing value={percent} size={148} stroke={14} label="Overall" />
            </div>
            <div>
              <h2 className="text-2xl font-black text-[#003c3c]">{missionMessage(percent)}</h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-500">
                Run the day from one checklist. Weighted completion keeps deep work more important than tiny tasks.
              </p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <MiniProgress label="Deep Work" value={Math.round((categoryPercent(record, "upsc") + categoryPercent(record, "aiml")) / 2)} />
                <MiniProgress label="Health & Recovery" value={Math.round((categoryPercent(record, "gym") + categoryPercent(record, "supplements")) / 2)} />
                <MiniProgress label="Career Progress" value={Math.round((categoryPercent(record, "project") + categoryPercent(record, "jobs")) / 2)} />
                <MiniProgress label="Night Routine" value={categoryPercent(record, "night")} />
              </div>
            </div>
          </div>
        </section>

        <section className="panel overflow-hidden">
          <div className="panel-title">Overall Stats</div>
          <div className="grid grid-cols-2 gap-3 p-4">
            <StatPill label="Goal" value={record.tasks.length} />
            <StatPill label="Completed" value={counts.completed} />
            <StatPill label="Left" value={counts.left} />
            <StatPill label="UPSC hrs" value={(minutesCompleted(record, "upsc") / 60).toFixed(1)} />
          </div>
        </section>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Target} label="Overall completion" value={`${percent}%`} detail="Weighted mission score" />
        <StatCard icon={Flame} label="Current streak" value={currentStreak(data.records)} detail="80%+ days in a row" />
        <StatCard icon={ShieldCheck} label="Best streak" value={bestStreak(data.records)} detail="Best 80%+ run recorded" />
        <StatCard icon={CheckCircle2} label="Tasks cleared" value={`${counts.completed}/${counts.total}`} detail="Raw checklist count" />
        <StatCard icon={CalendarDays} label="Weekly average" value={`${weekAverage(data.records, selectedDate)}%`} detail={`${weekDays.length} day command cycle`} />
        <StatCard icon={BarChart3} label="Monthly average" value={`${monthAverage(data.records, selectedDate)}%`} detail={`${monthDays.length} day review window`} />
        <StatCard icon={Dumbbell} label="Job/Gym completion" value={`${Math.round((categoryPercent(record, "jobs") + categoryPercent(record, "gym")) / 2)}%`} detail="Pipeline plus training" />
        <StatCard icon={Moon} label="Supplements" value={`${categoryPercent(record, "supplements")}%`} detail="Fish oil, calcium, creatine, magnesium" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <ContributionHeatmap data={data} year={selected.getFullYear()} onSelectDate={onSelectDate} />
        <CategoryScoreboard record={record} />
      </div>
    </section>
  );
}

function CalendarSection({
  data,
  monthDate,
  selectedDate,
  onMonthDateChange,
  onSelectDate,
  onOpenDay,
}: {
  data: AppData;
  monthDate: Date;
  selectedDate: string;
  onMonthDateChange: (date: Date) => void;
  onSelectDate: (dateKey: string) => void;
  onOpenDay: (dateKey: string) => void;
}) {
  const monthDays = getMonthDays(monthDate.getFullYear(), monthDate.getMonth());
  const selectedRecord = getRecord(data, selectedDate);
  const counts = rawCounts(selectedRecord);
  const completedTasks = selectedRecord.tasks.filter((task) => task.completed);
  const missedTasks = selectedRecord.tasks.filter((task) => !task.completed);
  const leadingBlanks = Array(monthDays[0].getDay()).fill(null) as Array<Date | null>;
  const calendarCells = [...leadingBlanks, ...monthDays];

  return (
    <section className="space-y-4">
      <div className="panel p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-black text-[#003c3c]">Calendar Command Deck</h2>
            <p className="text-sm text-slate-500">Click any date to inspect what happened that day. Open the daily tracker to edit it.</p>
          </div>
          <div className="flex gap-2">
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

      <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
        <section className="panel overflow-hidden">
          <div className="panel-title flex items-center justify-between">
            <span>{monthDate.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</span>
            <span>Daily Records</span>
          </div>
          <div className="p-4">
            <div className="mb-2 grid grid-cols-7 gap-2 text-center text-xs font-black uppercase text-slate-500">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-2">
              {calendarCells.map((day, index) => {
                if (!day) return <span key={`blank-${index}`} />;
                const key = toDateKey(day);
                const record = getRecord(data, key);
                const percent = completionPercent(record);
                const dayCounts = rawCounts(record);
                const isSelected = key === selectedDate;
                return (
                  <button
                    type="button"
                    key={key}
                    aria-label={`Select ${key}`}
                    onClick={() => onSelectDate(key)}
                    className={`calendar-day ${isSelected ? "calendar-day-active" : ""}`}
                  >
                    <span className="block text-sm font-black">{day.getDate()}</span>
                    <span className="mt-3 block text-lg font-black text-[#003c3c]">{percent}%</span>
                    <span className="mt-1 block text-[11px] font-bold text-slate-500">
                      {dayCounts.completed}/{dayCounts.total} done
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <aside className="panel overflow-hidden">
          <div className="panel-title">Day Detail</div>
          <div className="space-y-4 p-4">
            <div>
              <p className="text-xs font-black uppercase text-slate-500">Selected day</p>
              <h3 className="text-2xl font-black text-[#003c3c]">{formatLongDate(selectedDate)}</h3>
              <p className="mt-1 text-sm font-bold text-slate-600">{missionMessage(completionPercent(selectedRecord))}</p>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <StatPill label="Score" value={`${completionPercent(selectedRecord)}%`} />
              <StatPill label="Done" value={counts.completed} />
              <StatPill label="Left" value={counts.left} />
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <p className="mb-2 flex items-center gap-2 text-sm font-black text-[#003c3c]">
                <Clock size={16} />
                Time & hours
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs font-bold text-slate-600">
                <span>UPSC: {(minutesCompleted(selectedRecord, "upsc") / 60).toFixed(1)}h</span>
                <span>AI/ML: {(minutesCompleted(selectedRecord, "aiml") / 60).toFixed(1)}h</span>
                <span>Supplements: {categoryPercent(selectedRecord, "supplements")}%</span>
                <span>Night: {categoryPercent(selectedRecord, "night")}%</span>
              </div>
            </div>
            <TaskSummary title="Completed" tasks={completedTasks} empty="Nothing completed yet." />
            <TaskSummary title="Missed / Left" tasks={missedTasks} empty="Everything cleared." />
            <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
              <p className="font-black text-[#003c3c]">Notes</p>
              <p className="mt-1 whitespace-pre-wrap">{selectedRecord.notes || "No notes saved for this day."}</p>
            </div>
            <button type="button" className="action-button w-full" onClick={() => onOpenDay(selectedDate)}>
              Open daily tracker
            </button>
          </div>
        </aside>
      </div>
    </section>
  );
}

function TaskSummary({ title, tasks, empty }: { title: string; tasks: DailyRecord["tasks"]; empty: string }) {
  return (
    <div>
      <p className="mb-2 text-sm font-black uppercase text-slate-500">{title}</p>
      <div className="max-h-56 space-y-2 overflow-auto pr-1">
        {tasks.length === 0 ? <p className="rounded-md bg-slate-50 p-3 text-sm text-slate-500">{empty}</p> : null}
        {tasks.map((task) => (
          <div key={task.id} className="rounded-md border border-slate-200 p-2 text-sm">
            <p className="font-bold text-slate-800">{task.title}</p>
            <p className="text-xs text-slate-500">
              {task.targetMinutes ? `${task.targetMinutes} min` : "No hour target"}
              {task.scheduledTime ? ` - ${task.scheduledTime}` : ""}
              {task.scheduleLabel ? ` - ${task.scheduleLabel}` : ""}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function MiniProgress({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-slate-200 p-3">
      <div className="mb-2 flex items-center justify-between text-xs font-black uppercase text-slate-500">
        <span>{label}</span>
        <span>{value}%</span>
      </div>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function StatPill({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-md bg-slate-50 p-3 text-center">
      <div className="text-xs font-black uppercase text-[#003c3c]">{label}</div>
      <div className="mt-1 text-2xl font-black text-slate-800">{value}</div>
    </div>
  );
}

function CategoryScoreboard({ record }: { record: DailyRecord }) {
  return (
    <section className="panel overflow-hidden">
      <div className="panel-title">Analysis</div>
      <div className="space-y-3 p-4">
        {categoryMeta.map((category) => {
          const value = categoryPercent(record, category.id);
          return (
            <div key={category.id}>
              <div className="mb-1 flex justify-between text-xs font-bold text-slate-600">
                <span>{category.label}</span>
                <span>{value}%</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${value}%`, backgroundColor: category.color }} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function DailyNotes({ record, onChange }: { record: DailyRecord; onChange: (patch: Partial<DailyRecord>) => void }) {
  return (
    <aside className="space-y-4">
      <section className="panel overflow-hidden">
        <div className="panel-title">Daily Notes</div>
        <div className="space-y-4 p-4">
          <label className="block text-sm font-bold text-slate-600">
            Notes
            <textarea
              value={record.notes ?? ""}
              onChange={(event) => onChange({ notes: event.target.value })}
              className="field mt-1 min-h-36 w-full"
              placeholder="What mattered today?"
            />
          </label>
          <label className="block text-sm font-bold text-slate-600">
            Mood
            <input
              type="number"
              min="1"
              max="10"
              value={record.mood ?? ""}
              onChange={(event) => onChange({ mood: event.target.value ? Number(event.target.value) : undefined })}
              className="field mt-1 w-full"
              placeholder="1-10"
            />
          </label>
          <label className="block text-sm font-bold text-slate-600">
            Hours of sleep
            <input
              type="number"
              min="0"
              step="0.25"
              value={record.sleepHours ?? ""}
              onChange={(event) => onChange({ sleepHours: event.target.value ? Number(event.target.value) : undefined })}
              className="field mt-1 w-full"
              placeholder="No fixed bedtime required"
            />
          </label>
        </div>
      </section>
      <section className="panel overflow-hidden">
        <div className="panel-title">Health & Recovery</div>
        <div className="space-y-3 p-4 text-sm text-slate-600">
          <p className="font-bold text-[#003c3c]">Night Shutdown</p>
          <p>Track the routine, not the exact sleep time: story reading, tomorrow planning, and no doomscrolling.</p>
        </div>
      </section>
    </aside>
  );
}

export default App;
