"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  KeyRound,
  User,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  Briefcase,
  Store,
  ShieldCheck,
} from "lucide-react";

export default function SalespersonLoginPage() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError("Please enter your username and password.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Authentication failed.");
      }

      if (data?.user?.role === "ADMIN") {
        router.push("/admin/dashboard");
      } else {
        router.push("/salesperson/dashboard");
      }
      router.refresh();
    } catch (err: any) {
      setError(err.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-background flex flex-col justify-center items-center p-4 sm:p-6 lg:p-8 font-sans">
      <div className="w-full max-w-[480px] flex flex-col items-center">
        {/* Header Telemetry */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-primary text-white flex items-center justify-center mb-3 shadow-md border border-surface-tint">
            <Briefcase className="w-7 h-7" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-surface-container-low rounded-full mb-2 border border-outline-variant text-on-surface-variant font-mono text-[11px] uppercase tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Haritha Enterprises • Sales Portal</span>
          </div>

          <h1 className="font-headline text-2xl sm:text-3xl font-semibold text-on-surface tracking-tight">
            Sales Consultant Workspace
          </h1>
          <p className="font-sans text-xs text-on-surface-variant mt-1.5 max-w-[380px] leading-relaxed">
            Enter your retail representative credentials to access assigned visitors, stage 2 completion, and customer follow-up pipelines.
          </p>
        </div>

        {/* Main Card */}
        <div className="w-full bg-surface-container-lowest border border-outline-variant shadow-elevated rounded-2xl p-6 sm:p-8 flex flex-col relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-surface-tint to-blue-500" />

          {error && (
            <div className="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="flex-1">{error}</span>
              </div>
              {(error.toLowerCase().includes("attempt") ||
                error.toLowerCase().includes("minute") ||
                error.toLowerCase().includes("lock")) && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await fetch("/api/auth/unlock?reset=true");
                      setError("Lockout timer has been reset. You may log in now.");
                    } catch (e) {
                      console.error(e);
                    }
                  }}
                  className="self-start text-[11px] font-semibold text-rose-800 bg-rose-100 hover:bg-rose-200 border border-rose-300 px-3 py-1 rounded transition-colors"
                >
                  Reset Lockout Timer Now
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="sales-user" className="font-mono text-xs text-on-surface flex items-center justify-between">
                <span>Staff Username or Email</span>
                <span className="text-[10px] text-slate-400">STAFF-ID</span>
              </label>
              <div className="relative flex items-center">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  id="sales-user"
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. rajesh.s or staff.name"
                  className="w-full pl-10 pr-4 py-2.5 bg-surface-container-low text-on-surface font-mono text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="sales-pass" className="font-mono text-xs text-on-surface flex items-center justify-between">
                <span>Password</span>
                <span className="text-[10px] text-slate-400">SECURE</span>
              </label>
              <div className="relative flex items-center">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  id="sales-pass"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-11 py-2.5 bg-surface-container-low text-on-surface font-sans text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 p-1 text-slate-400 hover:text-slate-700"
                  aria-label="Toggle password view"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full py-3 px-6 bg-primary hover:bg-primary-container text-white font-sans font-medium text-sm rounded-xl shadow-md flex items-center justify-center gap-2 transition-all transform active:scale-[0.99] disabled:opacity-50 cursor-pointer"
            >
              <span>{loading ? "Authenticating Consultant..." : "Sign In to Sales Portal"}</span>
              <ArrowRight className="w-4 h-4 text-blue-200" />
            </button>
          </form>

          {/* Quick Demo Staff Credentials */}
          <div className="mt-5 p-3 rounded-xl bg-surface-container-low border border-outline-variant flex flex-col gap-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-600">
              <span>Quick Login (Demo Staff):</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setUsername("rajesh.s");
                setPassword("Sales123!");
                setError("");
              }}
              className="p-2 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-left transition-colors flex flex-col"
            >
              <span className="text-xs font-semibold text-primary">💼 Rajesh Sharma (Whitefield Branch)</span>
              <span className="text-[10px] text-slate-500 font-mono">rajesh.s / Sales123!</span>
            </button>
          </div>

          {/* Switch to Admin */}
          <div className="mt-4 pt-3 border-t border-slate-100 text-center text-xs text-slate-500">
            Are you a Store Administrator?{" "}
            <Link href="/login" className="text-primary font-semibold hover:underline">
              Access Admin Gateway
            </Link>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-5 text-slate-400 font-mono text-[11px]">
          Haritha Enterprises • Multi-Branch Retail Network
        </div>
      </div>
    </main>
  );
}
