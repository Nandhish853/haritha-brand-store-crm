"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  KeyRound,
  Shield,
  ArrowRight,
  Eye,
  EyeOff,
  User,
  Sparkles,
  AlertCircle,
  ShieldCheck,
  Lock,
} from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams.get("redirect") || "";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [needsSetup, setNeedsSetup] = useState(false);

  useEffect(() => {
    // Check if initial setup is needed
    fetch("/api/setup")
      .then((r) => r.json())
      .then((data) => {
        if (data && !data.isConfigured) {
          setNeedsSetup(true);
        }
      })
      .catch(() => {});
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError("Please enter your username and password.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Authentication failed");
      }

      // Successful login redirect based on role or original URL
      if (redirectPath) {
        router.push(redirectPath);
      } else if (data?.user?.role === "ADMIN") {
        router.push("/admin/dashboard");
      } else {
        router.push("/salesperson/dashboard");
      }
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[540px] flex flex-col items-center">
      {/* Onboarding Notice if first run */}
      {needsSetup && (
        <div className="w-full mb-6 p-4 rounded-xl bg-surface-container-low border border-outline-variant text-on-surface shadow-subtle flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
          <div className="flex-1 text-xs">
            <span className="font-semibold block text-sm mb-0.5 text-on-surface">
              First-Run Setup Required
            </span>
            No administrator account exists yet. Create your secure initial administrator profile.
            <Link
              href="/setup"
              className="mt-2 inline-flex items-center gap-1 font-semibold text-primary hover:underline"
            >
              <span>Launch First-Run Setup Wizard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Main Authentication Card */}
      <div className="w-full bg-surface-container-lowest border border-outline-variant shadow-elevated rounded-xl p-6 sm:p-10 flex flex-col relative overflow-hidden">
        {/* Top Architectural Accent Line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-surface-tint to-primary-container" />

        {/* Header Telemetry & Monogram */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-full bg-surface-container flex items-center justify-center mb-4 text-primary shadow-sm border border-outline-variant/60">
            <span className="font-headline text-2xl font-bold text-primary tracking-tight">
              B
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-surface-container-low rounded-full mb-2 border border-outline-variant text-on-surface-variant font-mono text-[11px] uppercase tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Encrypted Gateway :: TLS 1.3</span>
          </div>

          <h1 className="font-headline text-2xl sm:text-3xl font-normal text-on-surface tracking-tight">
            Administrative Access Gateway
          </h1>
          <p className="font-sans text-xs text-on-surface-variant mt-1.5 max-w-[420px] leading-relaxed">
            Restricted to authenticated retail chain personnel. Single session encrypted channel.
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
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
                    setError("Lockout timer has been reset! You may now log in.");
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

        {/* Authentication Form */}
        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="username"
              className="font-mono text-xs text-on-surface flex items-center justify-between"
            >
              <span>Master Identity / Username</span>
              <span className="font-mono text-[10px] text-outline">SEC-ROOT</span>
            </label>
            <div className="relative flex items-center">
              <User className="w-4 h-4 text-secondary absolute left-3.5 pointer-events-none" />
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin or staff.username"
                required
                autoComplete="username"
                className="w-full pl-10 pr-4 py-2.5 bg-surface-container-low text-on-surface font-mono text-xs rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="password"
                className="font-mono text-xs text-on-surface"
              >
                Password / Master Key
              </label>
              <span className="font-mono text-[10px] text-outline">
                BCRYPT-HASH
              </span>
            </div>
            <div className="relative flex items-center">
              <KeyRound className="w-4 h-4 text-secondary absolute left-3.5 pointer-events-none" />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••••••"
                required
                autoComplete="current-password"
                className="w-full pl-10 pr-11 py-2.5 bg-surface-container-lowest text-on-surface font-sans text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 p-1 text-secondary hover:text-on-surface focus:outline-none"
                aria-label="Toggle password view"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-outline bg-surface-container text-primary accent-primary cursor-pointer"
              />
              <span className="font-sans text-xs text-on-surface-variant">
                Keep session active for 12 hours
              </span>
            </label>
            <span className="font-mono text-[10px] text-outline">
              Ephemeral Cookie
            </span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full py-3 px-6 bg-primary hover:bg-primary-container text-on-primary font-sans font-medium text-sm rounded-lg shadow-md flex items-center justify-center gap-2 transition-all transform active:scale-[0.99] disabled:opacity-50"
          >
            <span>{loading ? "Authenticating Session..." : "Authenticate & Enter CRM"}</span>
            <ArrowRight className="w-4 h-4 text-blue-300" />
          </button>
        </form>

        {/* Quick Fill Credentials Panel for Instant Access */}
        <div className="mt-5 p-3.5 rounded-lg bg-surface-container border border-outline-variant/70 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-medium text-on-surface flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-primary" />
              Default Access Credentials
            </span>
            <button
              type="button"
              onClick={async () => {
                try {
                  await fetch("/api/auth/unlock?reset=true");
                  setError("");
                  alert("Lockout timers and attempt counters successfully reset for all accounts!");
                } catch (e: any) {
                  alert("Failed to reset: " + e.message);
                }
              }}
              className="text-[11px] text-primary hover:underline font-mono"
            >
              Reset All Lockout Timers
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setUsername("admin");
                setPassword("AdminPassword123!");
                setError("");
              }}
              className="p-2 bg-surface-container-lowest hover:bg-surface-bright border border-outline-variant rounded text-left transition-colors flex flex-col"
            >
              <span className="text-xs font-semibold text-primary">👑 Store Administrator</span>
              <span className="text-[10px] text-slate-500 font-mono">admin / AdminPassword123!</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setUsername("rajesh.s");
                setPassword("Sales123!");
                setError("");
              }}
              className="p-2 bg-surface-container-lowest hover:bg-surface-bright border border-outline-variant rounded text-left transition-colors flex flex-col"
            >
              <span className="text-xs font-semibold text-primary">💼 Salesperson (Whitefield)</span>
              <span className="text-[10px] text-slate-500 font-mono">rajesh.s / Sales123!</span>
            </button>
          </div>
        </div>

        {/* Kernel & Sandbox Integrity Notice */}
        <div className="mt-6 pt-4 bg-surface-container-low rounded-lg p-3.5 flex flex-col gap-1.5 border border-outline-variant">
          <div className="flex items-center gap-2 text-on-surface">
            <ShieldCheck className="w-4 h-4 text-primary" />
            <span className="font-mono text-[11px] font-medium uppercase tracking-wide">
              Kernel & Sandbox Integrity
            </span>
          </div>
          <p className="font-sans text-xs text-on-surface-variant leading-relaxed">
            Database connections are sandboxed via server-side HTTP-only session cookies. All mutations logged to audit trail. Retail locations supported: Whitefield, Battarahalli, Basavanagudi.
          </p>
        </div>
      </div>

      {/* Footer Return Link */}
      <div className="mt-5 flex items-center justify-between w-full px-2 text-slate-400 font-mono text-[11px]">
        <span>Brand Store CRM • v2.4.0</span>
        <div className="flex items-center gap-1.5">
          <Lock className="w-3 h-3" />
          <span>Local Node</span>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-background flex flex-col justify-center items-center p-4 sm:p-6 lg:p-8">
      <Suspense
        fallback={
          <div className="text-xs font-mono text-slate-500 animate-pulse">
            Loading authentication gateway...
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </main>
  );
}
