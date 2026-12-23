import React from "react";
import Link from "next/link";
import { UserPlus, Building2, Calendar, ArrowUpRight } from "lucide-react";
import { format } from "date-fns";

interface HeaderProps {
  title: string;
  subtitle?: string;
  user?: {
    name?: string;
    role?: "ADMIN" | "SALESPERSON" | string;
    storeName?: string | null;
  } | null;
  actions?: React.ReactNode;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  user,
  actions,
}) => {
  const todayFormatted = format(new Date(), "dd MMMM yyyy");

  return (
    <header className="sticky top-0 z-30 bg-surface-container-lowest/95 backdrop-blur-md border-b border-outline-variant px-6 lg:px-8 py-4 transition-all">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        {/* Left Section: Context Hierarchy & Titles */}
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-slate-500 uppercase tracking-wider mb-1">
            <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-container-low text-primary font-medium border border-outline-variant/60">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Production • Live CRM</span>
            </span>
            <span className="text-slate-300">•</span>
            <span className="flex items-center gap-1 text-on-surface-variant">
              <Building2 className="w-3.5 h-3.5 text-surface-tint" />
              <span>{user?.storeName || "All Store Locations (HQ)"}</span>
            </span>
            <span className="text-slate-300 hidden sm:inline">•</span>
            <span className="hidden sm:flex items-center gap-1 text-slate-400">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>{todayFormatted}</span>
            </span>
          </div>

          <h1 className="text-2xl lg:text-3xl font-headline font-normal text-on-surface tracking-tight">
            {title}
          </h1>

          {subtitle && (
            <p className="text-xs text-on-surface-variant mt-1 font-sans max-w-2xl leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>

        {/* Right Section: Telemetry & Actions */}
        <div className="flex items-center gap-3 shrink-0">
          {actions}
          <Link
            href="/register"
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-primary hover:bg-primary-container text-white font-sans font-medium text-xs rounded-lg shadow-sm transition-all hover:shadow"
          >
            <UserPlus className="w-4 h-4" />
            <span>Register Visitor</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-blue-300 ml-0.5" />
          </Link>

          <div className="hidden sm:block h-5 w-px bg-outline-variant" />

          {/* User Monogram Chip */}
          <div className="hidden sm:flex items-center gap-2.5 pl-1">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-xs font-semibold shadow-sm">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div className="flex flex-col text-left">
              <span className="text-xs font-medium text-on-surface leading-tight">
                {user?.name || "Authenticating..."}
              </span>
              <span className="text-[10px] font-mono text-slate-500 leading-none">
                {user?.role === "ADMIN"
                  ? "General Manager"
                  : user?.role === "SALESPERSON"
                  ? "Sales Representative"
                  : "Authorized Staff"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
