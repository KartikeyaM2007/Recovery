import type { LucideIcon } from "lucide-react";

type StatCardProps = {
  icon: LucideIcon;
  label: string;
  value: string | number;
  detail?: string;
};

export function StatCard({ icon: Icon, label, value, detail }: StatCardProps) {
  return (
    <section className="metric-card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase text-slate-500">{label}</p>
          <p className="mt-2 text-3xl font-black text-[#003c3c]">{value}</p>
        </div>
        <div className="rounded-md bg-[#e6f6ef] p-2 text-[#005f4f]">
          <Icon size={20} />
        </div>
      </div>
      {detail ? <p className="mt-3 text-sm text-slate-500">{detail}</p> : null}
    </section>
  );
}
