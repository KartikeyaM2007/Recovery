import { Check, Download, RotateCcw, Upload } from "lucide-react";
import type { AppData, AppearanceTheme, AppSettings } from "../types";

type SettingsPanelProps = {
  data: AppData;
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
  onImport: (file: File) => void;
  onReset: () => void;
};

const appearanceOptions: Array<{
  id: AppearanceTheme;
  name: string;
  description: string;
  swatches: [string, string, string];
}> = [
  {
    id: "recovery",
    name: "Recovery Cream",
    description: "Warm cream, black, and deep teal.",
    swatches: ["#fffaf0", "#0a0a0a", "#1a3a3a"],
  },
  {
    id: "straight",
    name: "Straight Black",
    description: "Major black surfaces with white text.",
    swatches: ["#090909", "#ffffff", "#2f2f2f"],
  },
  {
    id: "blueprint",
    name: "Blue White",
    description: "Clean blue and white focus layout.",
    swatches: ["#f5f9ff", "#0f2f5f", "#2563eb"],
  },
  {
    id: "paper",
    name: "Paper Ink",
    description: "White canvas with crisp black type.",
    swatches: ["#ffffff", "#111111", "#f1f1f1"],
  },
  {
    id: "mono",
    name: "Monochrome",
    description: "Neutral grayscale for low-distraction use.",
    swatches: ["#f4f4f4", "#242424", "#737373"],
  },
  {
    id: "sage",
    name: "Sage Calm",
    description: "Quiet green tones for recovery planning.",
    swatches: ["#f4fbf6", "#12362a", "#7fb89a"],
  },
  {
    id: "midnight",
    name: "Midnight Focus",
    description: "Dark navy, soft panels, and blue accents.",
    swatches: ["#08111f", "#eaf2ff", "#6aa9ff"],
  },
];

export function SettingsPanel({ data, settings, onSettingsChange, onImport, onReset }: SettingsPanelProps) {
  function exportJson() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `life-command-center-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="grid gap-4 lg:grid-cols-2">
      <div className="panel overflow-hidden lg:col-span-2">
        <div className="panel-title">Appearance Layout</div>
        <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
          {appearanceOptions.map((option) => {
            const active = settings.theme === option.id;
            return (
              <button
                type="button"
                className={active ? "appearance-card appearance-card-active" : "appearance-card"}
                key={option.id}
                onClick={() => onSettingsChange({ ...settings, theme: option.id })}
                aria-pressed={active}
              >
                <span className="flex items-start justify-between gap-3">
                  <span>
                    <span className="block text-sm font-black">{option.name}</span>
                    <span className="mt-1 block text-xs font-bold">{option.description}</span>
                  </span>
                  {active ? (
                    <span className="appearance-check">
                      <Check size={14} strokeWidth={3} />
                    </span>
                  ) : null}
                </span>
                <span className="mt-4 flex gap-2">
                  {option.swatches.map((swatch) => (
                    <span className="appearance-swatch" key={swatch} style={{ backgroundColor: swatch }} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="panel overflow-hidden">
        <div className="panel-title">Mission Settings</div>
        <div className="space-y-4 p-4">
          <label className="block text-sm font-bold text-slate-600">
            UPSC target hours
            <input
              type="number"
              min="1"
              value={settings.upscTargetHours}
              onChange={(event) => onSettingsChange({ ...settings, upscTargetHours: Number(event.target.value) })}
              className="field mt-1 w-full"
            />
          </label>
          <label className="block text-sm font-bold text-slate-600">
            AI/ML target hours
            <input
              type="number"
              min="1"
              value={settings.aimlTargetHours}
              onChange={(event) => onSettingsChange({ ...settings, aimlTargetHours: Number(event.target.value) })}
              className="field mt-1 w-full"
            />
          </label>
          <label className="block text-sm font-bold text-slate-600">
            DSA target problems
            <input
              type="number"
              min="1"
              value={settings.dsaTargetProblems}
              onChange={(event) => onSettingsChange({ ...settings, dsaTargetProblems: Number(event.target.value) })}
              className="field mt-1 w-full"
            />
          </label>
          <label className="block text-sm font-bold text-slate-600">
            Supplement list
            <textarea
              value={settings.supplements.join("\n")}
              onChange={(event) =>
                onSettingsChange({
                  ...settings,
                  supplements: event.target.value
                    .split("\n")
                    .map((item) => item.trim())
                    .filter(Boolean),
                })
              }
              className="field mt-1 min-h-40 w-full"
            />
          </label>
        </div>
      </div>

      <div className="panel overflow-hidden">
        <div className="panel-title">Data Controls</div>
        <div className="space-y-4 p-4">
          <button type="button" className="action-button w-full" onClick={exportJson}>
            <Download size={16} />
            Export JSON
          </button>
          <label className="ghost-button w-full">
            <Upload size={16} />
            Import JSON
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) onImport(file);
                event.target.value = "";
              }}
            />
          </label>
          <button type="button" className="danger-button w-full" onClick={onReset}>
            <RotateCcw size={16} />
            Reset all data
          </button>
          <div className="rounded-md bg-[#effaf5] p-4 text-sm text-slate-600">
            Data lives in this browser&apos;s localStorage. Export JSON before clearing browser data or switching devices.
          </div>
        </div>
      </div>
    </section>
  );
}
