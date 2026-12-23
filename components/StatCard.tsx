import React from "react";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  badge?: string;
  badgeColor?: "blue" | "amber" | "emerald" | "rose" | "slate";
  trend?: string;
  progressPercent?: number;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  badge,
  badgeColor = "blue",
  trend,
  progressPercent,
}) => {
  const badgeStyles = {
    blue: "bg-surface-container text-primary border-outline-variant",
    amber: "bg-amber-50 text-amber-800 border-amber-200",
    emerald: "bg-emerald-50 text-emerald-800 border-emerald-200",
    rose: "bg-rose-50 text-rose-800 border-rose-200",
    slate: "bg-surface-container-low text-secondary border-outline-variant",
  }[badgeColor];

  return (
    <div className="bg-surface-container-lowest border border-outline-variant/70 rounded-xl p-5 shadow-subtle hover:shadow-card hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between">
      <div className="flex items-start justify-between">
        <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-on-surface-variant">
          {title}
        </span>
        {Icon && (
          <div className="p-1.5 rounded bg-surface-container text-primary border border-outline-variant/50">
            <Icon className="w-4 h-4 text-primary" />
          </div>
        )}
      </div>

      <div className="my-3">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl lg:text-3xl font-headline font-semibold text-on-surface tracking-tight">
            {value}
          </span>
          {badge && (
            <span
              className={`text-[11px] font-mono px-2 py-0.5 rounded border ${badgeStyles}`}
            >
              {badge}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="font-mono text-[11px] text-slate-500 mt-1 leading-normal">
            {subtitle}
          </p>
        )}
      </div>

      {progressPercent !== undefined ? (
        <div className="w-full bg-surface-container-low h-1.5 rounded-full overflow-hidden mt-1 flex">
          <div
            className="bg-primary h-full rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
          />
        </div>
      ) : trend ? (
        <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-500 mt-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          <span>{trend}</span>
        </div>
      ) : null}
    </div>
  );
};
