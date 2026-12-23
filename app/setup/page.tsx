"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  Building,
  KeyRound,
  User,
  Mail,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  Sparkles,
} from "lucide-react";

export default function SetupPage() {
  const router = useRouter();
  const [alreadyConfigured, setAlreadyConfigured] = useState(false);
  const [loadingCheck, setLoadingCheck] = useState(true);

  const [name, setName] = useState("");
  const [username, setUsername] = useState("admin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetch("/api/setup")
      .then((r) => r.json())
      .then((data) => {
        if (data && data.isConfigured) {
          setAlreadyConfigured(true);
        }
      })
      .catch(console.error)
      .finally(() => setLoadingCheck(false));
  }, []);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !username || !email || !password) {
      setError("Please complete all required fields.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const res = await fetch("/api/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          username,
          email,
          password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Setup failed");
      }

      setSuccess(true);
      setTimeout(() => {
        router.push("/admin/dashboard");
      }, 1500);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (loadingCheck) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-4">
        <div className="text-center font-mono text-xs text-slate-500 animate-pulse">
          Checking system setup status...
        </div>
      </div>
    );
  }

  if (alreadyConfigured) {
    return (
      <main className="min-h-screen bg-surface flex flex-col justify-center items-center p-4">
        <div className="bg-white border border-outline-variant p-8 rounded-2xl max-w-md w-full shadow-subtle text-center">
          <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-6 h-6" />
          </div>
          <h2 className="font-headline font-semibold text-2xl text-on-surface mb-2">
            System Configured
          </h2>
          <p className="text-xs text-slate-500 mb-6">
            The Brand Store CRM administrator account has already been created. You can sign in using your credentials.
          </p>
          <Link
            href="/login"
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary-container"
          >
            <span>Proceed to Login</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-surface flex flex-col justify-center items-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-xl">
        <div className="bg-white border border-outline-variant shadow-elevated rounded-2xl p-6 sm:p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-primary via-blue-600 to-emerald-600" />

          {/* Header */}
          <div className="flex items-center gap-3 mb-6 pb-6 border-b border-slate-100">
            <div className="w-12 h-12 rounded-xl bg-primary text-white flex items-center justify-center font-headline text-2xl font-bold shadow-sm">
              <Sparkles className="w-6 h-6 text-blue-300" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-blue-50 text-blue-700 rounded-full text-[11px] font-mono mb-1">
                <span>First-Run Security Initializer</span>
              </div>
              <h1 className="font-headline text-2xl font-bold text-on-surface">
                Administrator Onboarding
              </h1>
              <p className="text-xs text-slate-500">
                Create the master administrator account. No default passwords are used.
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mb-5 p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle className="w-5 h-5 flex-shrink-0 text-emerald-600" />
              <span>
                Administrator created successfully! Initializing store nodes and redirecting...
              </span>
            </div>
          )}

          <form onSubmit={handleSetup} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                  Full Name *
                </label>
                <div className="relative flex items-center">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Master Administrator"
                    required
                    className="w-full pl-9 pr-3 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-primary shadow-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                  Master Username *
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  required
                  className="w-full px-3 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-primary shadow-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                Official Email Address *
              </label>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@brandstore.internal"
                  required
                  className="w-full pl-9 pr-3 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-primary shadow-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                  Password (min 8 chars) *
                </label>
                <div className="relative flex items-center">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    required
                    minLength={8}
                    className="w-full pl-9 pr-3 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-primary shadow-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                  Confirm Password *
                </label>
                <div className="relative flex items-center">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••••••"
                    required
                    minLength={8}
                    className="w-full pl-9 pr-3 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-primary shadow-sm"
                  />
                </div>
              </div>
            </div>

            {/* Store Initialization Notice */}
            <div className="p-3.5 rounded-xl bg-surface border border-outline-variant text-xs text-slate-600">
              <span className="font-semibold text-on-surface block mb-1">
                Automatic Store Nodes Provisioning:
              </span>
              <ul className="list-disc list-inside space-y-0.5 text-slate-500">
                <li>Whitefield Store (BLR-WF)</li>
                <li>Battarahalli Store (BLR-BH)</li>
                <li>Basavanagudi Store (BLR-BG)</li>
              </ul>
            </div>

            <button
              type="submit"
              disabled={loading || success}
              className="mt-2 w-full py-3 px-4 bg-primary hover:bg-primary-container text-white font-medium text-sm rounded-lg shadow-sm hover:shadow flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              <span>{loading ? "Creating Administrator..." : "Complete Setup & Launch CRM"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
