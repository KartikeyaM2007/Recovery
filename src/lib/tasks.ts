import type { AppSettings, CategoryMeta, HabitTemplate, Task, TaskCategory } from "../types";

export const categoryMeta: CategoryMeta[] = [
  { id: "upsc", label: "UPSC Preparation", shortLabel: "UPSC", weight: 35, color: "#003c3c" },
  { id: "aiml", label: "AI/ML Learning", shortLabel: "AI/ML", weight: 25, color: "#005f4f" },
  { id: "dsa", label: "DSA Practice", shortLabel: "DSA", weight: 10, color: "#087f5b" },
  { id: "project", label: "Project Building", shortLabel: "Project", weight: 10, color: "#0f766e" },
  { id: "jobs", label: "Career Pipeline", shortLabel: "Jobs", weight: 7, color: "#2563eb" },
  { id: "gym", label: "Gym Protocol", shortLabel: "Gym", weight: 8, color: "#16a34a" },
  { id: "supplements", label: "Supplements", shortLabel: "Supps", weight: 3, color: "#ca8a04" },
  { id: "night", label: "Night Shutdown", shortLabel: "Night", weight: 2, color: "#7c3aed" },
];

export const defaultSettings: AppSettings = {
  upscTargetHours: 6,
  aimlTargetHours: 4,
  dsaTargetProblems: 2,
  supplements: [
    "Fish oil",
    "Calcium",
    "Creatine tablet 1",
    "Creatine tablet 2",
    "Creatine tablet 3",
    "Magnesium before sleep",
  ],
  habitTemplates: [],
  deletedTaskIds: [],
  theme: "recovery",
};

const categoryWeight = (category: TaskCategory) =>
  categoryMeta.find((item) => item.id === category)?.weight ?? 0;

function distributeWeight(category: TaskCategory, count: number): number {
  return Number((categoryWeight(category) / count).toFixed(4));
}

export function buildDefaultTasks(settings: AppSettings, options: { includeDeleted?: boolean } = {}): Task[] {
  const supplements = settings.supplements.length > 0 ? settings.supplements : defaultSettings.supplements;
  const blueprints: Array<Omit<Task, "completed">> = [
    {
      id: "upsc-static",
      title: "UPSC Block 1: 2 hours static subject",
      category: "upsc",
      weight: distributeWeight("upsc", 4),
      targetMinutes: Math.round((settings.upscTargetHours * 60 * 2) / 6),
      scheduleLabel: "Deep work block",
    },
    {
      id: "upsc-ncert",
      title: "UPSC Block 2: 2 hours NCERT / standard book",
      category: "upsc",
      weight: distributeWeight("upsc", 4),
      targetMinutes: Math.round((settings.upscTargetHours * 60 * 2) / 6),
      scheduleLabel: "Deep work block",
    },
    {
      id: "upsc-current",
      title: "UPSC Block 3: 1 hour current affairs",
      category: "upsc",
      weight: distributeWeight("upsc", 4),
      targetMinutes: Math.round((settings.upscTargetHours * 60) / 6),
      scheduleLabel: "Current affairs",
    },
    {
      id: "upsc-answer",
      title: "UPSC Block 4: 1 hour answer writing / revision",
      category: "upsc",
      weight: distributeWeight("upsc", 4),
      targetMinutes: Math.round((settings.upscTargetHours * 60) / 6),
      scheduleLabel: "Revision block",
    },
    {
      id: "aiml-theory",
      title: "AI/ML Theory: 2 hours",
      category: "aiml",
      weight: distributeWeight("aiml", 2),
      targetMinutes: Math.round((settings.aimlTargetHours * 60) / 2),
      scheduleLabel: "Learning block",
    },
    {
      id: "aiml-coding",
      title: "AI/ML Coding / notebook / model work: 2 hours",
      category: "aiml",
      weight: distributeWeight("aiml", 2),
      targetMinutes: Math.round((settings.aimlTargetHours * 60) / 2),
      scheduleLabel: "Build block",
    },
    ...["DSA Problem 1", "DSA Problem 2", "DSA revision / notes"].map((title, index) => ({
      id: `dsa-${index + 1}`,
      title,
      category: "dsa" as const,
      weight: distributeWeight("dsa", 3),
    })),
    ...["One meaningful GitHub/project commit", "Feature / bugfix / documentation work"].map((title, index) => ({
      id: `project-${index + 1}`,
      title,
      category: "project" as const,
      weight: distributeWeight("project", 2),
    })),
    ...["Apply to jobs", "Send referral messages", "Tailor resume / cover letter", "Update job tracker"].map(
      (title, index) => ({
        id: `jobs-${index + 1}`,
        title,
        category: "jobs" as const,
        weight: distributeWeight("jobs", 4),
      }),
    ),
    ...["Gym workout", "Warm-up / mobility", "Post-workout recovery"].map((title, index) => ({
      id: `gym-${index + 1}`,
      title,
      category: "gym" as const,
      weight: distributeWeight("gym", 3),
    })),
    ...supplements.map((title, index) => ({
      id: `supplement-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || index}`,
      title,
      category: "supplements" as const,
      weight: distributeWeight("supplements", supplements.length),
      scheduleLabel: supplementTiming(title),
    })),
    ...["Read story for 30 minutes before sleep", "Plan tomorrow", "No doomscrolling before sleep"].map(
      (title, index) => ({
        id: `night-${index + 1}`,
        title,
        category: "night" as const,
        weight: distributeWeight("night", 3),
        targetMinutes: index === 0 ? 30 : undefined,
        scheduleLabel: index === 0 ? "Before sleep" : "Night shutdown",
      }),
    ),
    ...(settings.habitTemplates ?? []).map((template) => templateToTask(template)),
  ];

  const deletedTaskIds = new Set(options.includeDeleted ? [] : (settings.deletedTaskIds ?? []));
  return blueprints.filter((task) => !deletedTaskIds.has(task.id)).map((task) => ({ ...task, completed: false }));
}

export function getHiddenDefaultTasks(settings: AppSettings): Task[] {
  const deletedTaskIds = new Set(settings.deletedTaskIds ?? []);
  return buildDefaultTasks(settings, { includeDeleted: true }).filter((task) => deletedTaskIds.has(task.id));
}

export function mergeTasks(existing: Task[] | undefined, settings: AppSettings): Task[] {
  const defaults = buildDefaultTasks(settings);
  const existingById = new Map((existing ?? []).map((task) => [task.id, task]));
  const mergedDefaults = defaults.map((task) => {
    const saved = existingById.get(task.id);
    return saved
      ? {
          ...task,
          completed: saved.completed,
          completedAt: saved.completedAt,
          actualMinutes: saved.actualMinutes,
          scheduledTime: saved.scheduledTime ?? task.scheduledTime,
          scheduleLabel: saved.scheduleLabel ?? task.scheduleLabel,
        }
      : task;
  });
  const templateIds = new Set((settings.habitTemplates ?? []).map((template) => template.id));
  const customTasks = (existing ?? []).filter((task) => task.custom && (!task.templateId || !templateIds.has(task.templateId)));
  return [...mergedDefaults, ...customTasks];
}

export function createHabitTemplate({
  title,
  category,
  targetMinutes,
  scheduledTime,
  scheduleLabel,
}: Omit<HabitTemplate, "id">): HabitTemplate {
  return {
    id: `habit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title,
    category,
    targetMinutes,
    scheduledTime,
    scheduleLabel,
  };
}

export function templateToTask(template: HabitTemplate): Omit<Task, "completed"> {
  return {
    id: `template-${template.id}`,
    templateId: template.id,
    title: template.title,
    category: template.category,
    weight: 0,
    targetMinutes: template.targetMinutes,
    scheduledTime: template.scheduledTime,
    scheduleLabel: template.scheduleLabel,
    custom: true,
  };
}

export function createCustomTask(
  title: string,
  category: TaskCategory,
  targetMinutes?: number,
  scheduledTime?: string,
  scheduleLabel?: string,
): Task {
  return {
    ...templateToTask(createHabitTemplate({ title, category, targetMinutes, scheduledTime, scheduleLabel })),
    completed: false,
  };
}

function supplementTiming(title: string): string {
  const lower = title.toLowerCase();
  if (lower.includes("magnesium")) return "Before sleep";
  if (lower.includes("calcium")) return "With meal";
  if (lower.includes("creatine")) return "Around workout";
  if (lower.includes("fish")) return "With breakfast";
  return "Daily";
}
