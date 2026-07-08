import { Download, RotateCcw, Upload } from "lucide-react";
import type { AppData, AppSettings } from "../types";

type SettingsPanelProps = {
  data: AppData;
  settings: AppSettings;
  onSettingsChange: (settings: AppSettings) => void;
  onImport: (file: File) => void;
  onReset: () => void;
};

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
