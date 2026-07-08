export type TaskCategory =
  | "upsc"
  | "aiml"
  | "dsa"
  | "project"
  | "jobs"
  | "gym"
  | "supplements"
  | "night";

export type AppearanceTheme = "recovery" | "straight" | "blueprint" | "paper" | "mono" | "sage" | "midnight";

export type Task = {
  id: string;
  title: string;
  category: TaskCategory;
  weight: number;
  targetMinutes?: number;
  actualMinutes?: number;
  scheduledTime?: string;
  scheduleLabel?: string;
  completed: boolean;
  completedAt?: string;
  custom?: boolean;
  templateId?: string;
};

export type HabitTemplate = {
  id: string;
  title: string;
  category: TaskCategory;
  targetMinutes?: number;
  scheduledTime?: string;
  scheduleLabel?: string;
};

export type DailyRecord = {
  date: string;
  tasks: Task[];
  notes?: string;
  mood?: number;
  sleepHours?: number;
};

export type AppSettings = {
  upscTargetHours: number;
  aimlTargetHours: number;
  dsaTargetProblems: number;
  supplements: string[];
  habitTemplates: HabitTemplate[];
  deletedTaskIds: string[];
  theme: AppearanceTheme;
};

export type AppData = {
  records: Record<string, DailyRecord>;
  settings: AppSettings;
};

export type CategoryMeta = {
  id: TaskCategory;
  label: string;
  shortLabel: string;
  weight: number;
  color: string;
};
