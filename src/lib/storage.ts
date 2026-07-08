import type { AppData, AppearanceTheme, DailyRecord } from "../types";
import { mergeTasks, defaultSettings } from "./tasks";
import { toDateKey } from "./date";

const STORAGE_KEY = "life-command-center:v1";
const AUTO_RESTORE_TASK_IDS = new Set(["gym-1", "gym-2", "gym-3"]);
const VALID_THEMES = new Set<AppearanceTheme>(["recovery", "straight", "blueprint", "paper", "mono", "sage", "midnight"]);

export function emptyData(): AppData {
  return {
    records: {},
    settings: defaultSettings,
  };
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyData();
    const parsed = JSON.parse(raw) as Partial<AppData>;
    const deletedTaskIds = (parsed.settings?.deletedTaskIds ?? []).filter((taskId) => !AUTO_RESTORE_TASK_IDS.has(taskId));
    return {
      records: parsed.records ?? {},
      settings: {
        ...defaultSettings,
        ...(parsed.settings ?? {}),
        habitTemplates: parsed.settings?.habitTemplates ?? [],
        deletedTaskIds,
        theme: normalizeTheme(parsed.settings?.theme),
      },
    };
  } catch {
    return emptyData();
  }
}

export function saveData(data: AppData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function getRecord(data: AppData, dateKey = toDateKey(new Date())): DailyRecord {
  const existing = data.records[dateKey];
  return {
    date: dateKey,
    notes: existing?.notes ?? "",
    mood: existing?.mood,
    sleepHours: existing?.sleepHours,
    tasks: mergeTasks(existing?.tasks, data.settings),
  };
}

export function validateImport(value: unknown): AppData | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Partial<AppData>;
  if (!candidate.records || typeof candidate.records !== "object") return null;
  const deletedTaskIds = (candidate.settings?.deletedTaskIds ?? []).filter((taskId) => !AUTO_RESTORE_TASK_IDS.has(taskId));
  return {
    records: candidate.records,
    settings: {
      ...defaultSettings,
      ...(candidate.settings ?? {}),
      habitTemplates: candidate.settings?.habitTemplates ?? [],
      deletedTaskIds,
      theme: normalizeTheme(candidate.settings?.theme),
    },
  };
}

export function clearStoredData() {
  localStorage.removeItem(STORAGE_KEY);
}

function normalizeTheme(theme: unknown): AppearanceTheme {
  if (typeof theme === "string" && VALID_THEMES.has(theme as AppearanceTheme)) return theme as AppearanceTheme;
  return defaultSettings.theme;
}
