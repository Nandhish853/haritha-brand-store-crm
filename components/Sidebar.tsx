"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  UserPlus,
  Users,
  Clock,
  Briefcase,
  Store,
  FileSpreadsheet,
  LogOut,
  Menu,
  X,
  Shield,
  Layers,
  PhoneCall,
  Sparkles,
  Lock,
} from "lucide-react";

interface SidebarProps {
  user?: {
    id?: string;
    username?: string;
    name?: string;
    email?: string;
    role?: "ADMIN" | "SALESPERSON" | string;
    storeName?: string | null;
  } | null;
}

export const Sidebar: React.FC<SidebarProps> = ({ user }) => {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch (e) {
      console.error(e);
      router.push("/login");
    }
  };

  const adminNav = [
    { label: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
    { label: "Register Visitor", href: "/register", icon: UserPlus, highlight: true },
    { label: "All Visitors", href: "/admin/visitors", icon: Layers },
    { label: "Master Customers", href: "/admin/customers", icon: Users },
    { label: "Follow-up Backlog", href: "/admin/followups", icon: Clock },
    { label: "Salespeople", href: "/admin/salespeople", icon: Briefcase },
    { label: "Store Locations", href: "/admin/stores", icon: Store },
    { label: "Reports & Analytics", href: "/admin/reports", icon: FileSpreadsheet },
  ];

  const salespersonNav = [
    { label: "Personal Dashboard", href: "/salesperson/dashboard", icon: LayoutDashboard },
    { label: "Register Visitor", href: "/register", icon: UserPlus, highlight: true },
    { label: "Assigned Visitors", href: "/salesperson/visitors", icon: Layers },
    { label: "Follow-up Pipeline", href: "/salesperson/followups", icon: PhoneCall },
  ];

  const isAdmin = user?.role === "ADMIN";
  const isSalesperson = user?.role === "SALESPERSON";

  // Strict role separation:
  // Admin users see only admin navigation items.
  // Salespeople see only salesperson navigation items.
  // Unauthenticated/loading states never render privileged links.
  const navItems = isAdmin ? adminNav : isSalesperson ? salespersonNav : [];

  return (
    <>
      {/* Mobile Top Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-primary text-white z-40 flex items-center justify-between px-4 shadow-[0_1px_8px_rgba(0,0,0,0.08)]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary-container border border-surface-tint flex items-center justify-center font-headline text-lg font-bold">
            H
          </div>
          <div className="flex flex-col">
            <span className="font-headline text-base font-semibold tracking-tight">
              Haritha Enterprises
            </span>
            <span className="font-mono text-[10px] text-surface-variant uppercase tracking-wider">
              {isAdmin ? "ADMIN CRM" : isSalesperson ? "SALES CRM" : "CRM"}
            </span>
          </div>
        </div>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg hover:bg-primary-container text-white"
          aria-label="Toggle navigation drawer"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Backdrop for Mobile Drawer */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="lg:hidden fixed inset-0 bg-black/60 z-40 backdrop-blur-sm transition-opacity"
        />
      )}

      {/* Main Sidebar (Desktop fixed 72 / Mobile drawer) */}
      <aside
        className={`fixed top-0 bottom-0 left-0 w-72 bg-primary text-white z-50 flex flex-col justify-between py-6 shadow-[0_1px_8px_rgba(0,0,0,0.12)] transition-transform duration-300 ease-in-out ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex flex-col gap-5">
          {/* Logo & Brand Hierarchy */}
          <div className="px-6 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-container border border-surface-tint flex items-center justify-center font-headline text-xl font-bold text-white shadow-sm">
              H
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-lg font-semibold tracking-tight text-white leading-tight">
                Haritha Enterprises
              </span>
              <span className="font-mono text-[10px] text-surface-variant uppercase tracking-wider mt-0.5">
                Executive Retail CRM
              </span>
            </div>
          </div>

          {/* Hairline Divider */}
          <div className="px-6">
            <div className="h-px w-full bg-primary-container"></div>
          </div>

          {/* Node Scope Indicator */}
          <div className="px-6">
            <div className="px-3 py-2 rounded-lg bg-primary-container flex items-center justify-between border border-slate-700/40">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="text-xs text-slate-200 font-sans font-medium truncate max-w-[150px]">
                  {user?.storeName || (isAdmin ? "All Locations (Chain)" : "Showroom Terminal")}
                </span>
              </div>
              <span className="text-[10px] font-mono text-slate-400">
                {isAdmin ? "SEC-ROOT" : isSalesperson ? "NODE" : "AUTH"}
              </span>
            </div>
          </div>

          {/* Section Label */}
          <div className="px-6">
            <span className="font-mono text-[11px] text-slate-400 uppercase tracking-wider">
              Architecture Navigation
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-col gap-1 px-4">
            {!user ? (
              <div className="flex flex-col gap-2 px-2 py-3 animate-pulse">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-9 rounded-lg bg-primary-container/50 w-full" />
                ))}
                <span className="text-[10px] font-mono text-slate-400 text-center mt-1">
                  Authenticating session...
                </span>
              </div>
            ) : (
              navItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/register"
                    ? pathname === "/register"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-sans transition-all duration-150 ${
                      isActive
                        ? "bg-primary-container text-white font-medium border border-outline/30 shadow-sm"
                        : "text-slate-300 hover:bg-primary-container/60 hover:text-white"
                    } ${
                      item.highlight && !isActive
                        ? "border border-blue-500/30 bg-blue-950/20 text-blue-200"
                        : ""
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`w-4 h-4 ${
                          isActive
                            ? "text-blue-300"
                            : item.highlight
                            ? "text-blue-400"
                            : "text-slate-400"
                        }`}
                      />
                      <span>{item.label}</span>
                    </span>
                    {item.highlight && !isActive && (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono bg-blue-500/20 text-blue-300">
                        NEW
                      </span>
                    )}
                  </Link>
                );
              })
            )}
          </nav>
        </div>

        {/* Bottom Section: Telemetry, Status & User Controls */}
        <div className="px-6 flex flex-col gap-4 pt-4 border-t border-primary-container">
          {/* System Status Pill */}
          <div className="p-3 rounded-lg bg-primary-container flex flex-col gap-1 border border-slate-700/40">
            <span className="font-mono text-[10px] text-surface-variant uppercase tracking-wider">
              System Telemetry
            </span>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-xs text-white font-sans font-medium">99.98% Healthy • TLS 1.3</span>
            </div>
          </div>

          {/* User Profile Info */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-primary-container border border-slate-600 flex items-center justify-center text-sm font-medium text-white shadow-sm">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-sm font-medium text-white truncate leading-tight">
                {user?.name || "Authenticating..."}
              </span>
              <span className="text-[11px] font-mono text-slate-400 truncate">
                {user?.username ? `@${user.username}` : "Session Active"}
              </span>
            </div>
            {isAdmin && (
              <span className="p-1 rounded bg-amber-500/20 text-amber-300" title="System Administrator">
                <Shield className="w-3.5 h-3.5" />
              </span>
            )}
          </div>

          {/* Sign Out Button */}
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg text-xs font-medium text-slate-300 bg-slate-900/60 hover:bg-rose-950/40 hover:text-rose-300 border border-slate-800 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{loggingOut ? "Signing out..." : "Sign Out"}</span>
          </button>

          {/* Version Footer */}
          <div className="flex items-center justify-between text-slate-400 font-mono text-[10px]">
            <span>v2.4.0 • RETAIL-CRM</span>
            <Lock className="w-3 h-3 text-slate-500" />
          </div>
        </div>
      </aside>
    </>
  );
};
