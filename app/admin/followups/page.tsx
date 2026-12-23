"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import { StatusBadge } from "@/components/StatusBadge";
import { FollowUpModal } from "@/components/FollowUpModal";
import { ReassignModal } from "@/components/ReassignModal";
import {
  Clock,
  AlertCircle,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Phone,
  UserCheck,
  Download,
  Filter,
} from "lucide-react";
import {
  formatDate,
  formatDateTime,
  formatRelativeFollowUp,
} from "@/lib/utils";

export default function AdminFollowUpsPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [followUps, setFollowUps] = useState<any[]>([]);
  const [stores, setStores] = useState<any[]>([]);
  const [salespeople, setSalespeople] = useState<any[]>([]);

  // Filter state
  const [filterTab, setFilterTab] = useState<"dueToday" | "overdue" | "upcoming" | "completed" | "all">("dueToday");
  const [storeId, setStoreId] = useState("");
  const [salespersonId, setSalespersonId] = useState("");
  const [loading, setLoading] = useState(true);

  // Modals
  const [activeCustomer, setActiveCustomer] = useState<any>(null);
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);
  const [showReassignModal, setShowReassignModal] = useState(false);

  const loadFollowUps = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filterTab !== "all") params.append("filter", filterTab);
      if (storeId) params.append("storeId", storeId);
      if (salespersonId) params.append("salespersonId", salespersonId);

      const res = await fetch(`/api/followups?${params.toString()}`);
      const data = await res.json();
      if (data.followUps) {
        setFollowUps(data.followUps);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (!data?.authenticated || data?.user?.role !== "ADMIN") {
          router.push("/login");
          return;
        }
        setCurrentUser(data?.user);
      });

    fetch("/api/stores").then((r) => r.json()).then((d) => d.stores && setStores(d.stores));
    fetch("/api/salespeople").then((r) => r.json()).then((d) => d.salespeople && setSalespeople(d.salespeople));
  }, [router]);

  useEffect(() => {
    if (currentUser) {
      loadFollowUps();
    }
  }, [currentUser, filterTab, storeId, salespersonId]);

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center font-mono text-xs text-slate-500 animate-pulse">
        Verifying administrator session credentials...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col lg:flex-row">
      <Sidebar user={currentUser} />

      <div className="flex-1 lg:pl-72 flex flex-col min-w-0">
        <Header
          title="Follow-up Activity & Backlog"
          subtitle="Enterprise queue of scheduled customer calls, overdue alerts, and retail consultations"
          user={currentUser}
          actions={
            <Link
              href="/admin/reports"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-outline-variant font-medium text-xs rounded-lg shadow-sm transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Follow-up Log</span>
            </Link>
          }
        />

        <main className="p-6 lg:p-8 max-w-7xl w-full mx-auto flex flex-col gap-6">
          {/* Filter Bar with Tabs and Dropdowns */}
          <div className="bg-white border border-outline-variant p-4 rounded-xl shadow-subtle flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
            {/* Filter Tabs */}
            <div className="inline-flex items-center rounded-lg border border-outline-crisp bg-surface p-1 text-xs">
              {[
                { id: "dueToday", label: "Due Today", icon: Clock },
                { id: "overdue", label: "Overdue", icon: AlertCircle },
                { id: "upcoming", label: "Upcoming", icon: Calendar },
                { id: "completed", label: "Completed", icon: CheckCircle2 },
                { id: "all", label: "All Logs", icon: Filter },
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setFilterTab(tab.id as any)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all font-medium ${
                      filterTab === tab.id
                        ? "bg-white text-primary shadow-sm font-semibold"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Store & Rep Dropdowns */}
            <div className="flex items-center gap-3">
              <select
                value={storeId}
                onChange={(e) => setStoreId(e.target.value)}
                className="px-3 py-1.5 bg-surface border border-outline-crisp rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:border-primary shadow-sm"
              >
                <option value="">All Stores</option>
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>

              <select
                value={salespersonId}
                onChange={(e) => setSalespersonId(e.target.value)}
                className="px-3 py-1.5 bg-surface border border-outline-crisp rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:border-primary shadow-sm"
              >
                <option value="">All Sales Representatives</option>
                {salespeople.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Follow-ups Table */}
          <div className="bg-white border border-outline-variant rounded-2xl shadow-subtle overflow-hidden relative">
            <div className="h-1 bg-gradient-to-r from-primary via-blue-700 to-amber-500" />
            <div className="table-container">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface text-slate-600 font-mono uppercase text-[11px] border-b border-outline-variant">
                  <tr>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Store</th>
                    <th className="py-3.5 px-4">Salesperson</th>
                    <th className="py-3.5 px-4">Method & Outcome</th>
                    <th className="py-3.5 px-4">Conversation Notes</th>
                    <th className="py-3.5 px-4">Customer Status</th>
                    <th className="py-3.5 px-4">Scheduled Due Date</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-500 font-mono">
                        Loading follow-up records...
                      </td>
                    </tr>
                  ) : followUps.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-500 font-mono">
                        No follow-up records found in this queue.
                      </td>
                    </tr>
                  ) : (
                    followUps.map((f) => {
                      const timing = f.nextFollowUpDate
                        ? formatRelativeFollowUp(f.nextFollowUpDate)
                        : null;

                      return (
                        <tr key={f.id} className="hover:bg-slate-50/50">
                          <td className="py-3.5 px-4">
                            <Link
                              href={`/customers/${f.customer.id}`}
                              className="font-semibold text-slate-900 hover:text-blue-600 block text-xs"
                            >
                              {f.customer.name}
                            </Link>
                            <span className="text-[11px] font-mono text-slate-500">
                              {f.customer.phone}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">{f.customer.store?.name}</td>
                          <td className="py-3.5 px-4 text-slate-700 font-medium">
                            {f.salesperson.name}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2 py-0.5 rounded bg-surface border border-outline-variant text-[10px] font-mono text-slate-700 block w-fit mb-1">
                              {f.contactMethod}
                            </span>
                            <span className="font-medium text-slate-900 block max-w-xs">
                              {f.outcome}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 max-w-xs">
                            <p className="text-slate-600 line-clamp-2 leading-relaxed">
                              {f.notes}
                            </p>
                          </td>
                          <td className="py-3.5 px-4">
                            <StatusBadge status={f.customer.currentStatus} size="sm" />
                          </td>
                          <td className="py-3.5 px-4 font-mono">
                            {timing ? (
                              <span
                                className={`font-semibold ${
                                  timing.isOverdue
                                    ? "text-rose-600"
                                    : timing.isDueToday
                                    ? "text-amber-600"
                                    : "text-slate-700"
                                }`}
                              >
                                {timing.text}
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => {
                                  setActiveCustomer(f.customer);
                                  setShowFollowUpModal(true);
                                }}
                                className="px-2 py-1 bg-surface hover:bg-slate-200 text-slate-700 rounded text-[11px] font-medium"
                              >
                                Update
                              </button>
                              <button
                                onClick={() => {
                                  setActiveCustomer({
                                    id: f.customer.id,
                                    name: f.customer.name,
                                    currentSalesperson: f.salesperson.name,
                                  });
                                  setShowReassignModal(true);
                                }}
                                className="p-1 rounded hover:bg-slate-100 text-slate-600"
                                title="Reassign Salesperson"
                              >
                                <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                              </button>
                              <Link
                                href={`/customers/${f.customer.id}`}
                                className="p-1 rounded hover:bg-slate-100 text-slate-600"
                                title="View Customer Profile"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>

      {activeCustomer && (
        <>
          <FollowUpModal
            isOpen={showFollowUpModal}
            onClose={() => {
              setShowFollowUpModal(false);
              setActiveCustomer(null);
            }}
            onSuccess={loadFollowUps}
            customer={activeCustomer}
          />

          <ReassignModal
            isOpen={showReassignModal}
            onClose={() => {
              setShowReassignModal(false);
              setActiveCustomer(null);
            }}
            onSuccess={loadFollowUps}
            customer={activeCustomer}
          />
        </>
      )}
    </div>
  );
}
