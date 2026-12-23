"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import { StatusBadge } from "@/components/StatusBadge";
import { FollowUpModal } from "@/components/FollowUpModal";
import {
  Clock,
  AlertCircle,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Phone,
  PhoneCall,
  Filter,
} from "lucide-react";
import {
  formatDate,
  formatDateTime,
  formatRelativeFollowUp,
} from "@/lib/utils";

export default function SalespersonFollowUpsPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [followUps, setFollowUps] = useState<any[]>([]);
  const [filterTab, setFilterTab] = useState<"dueToday" | "overdue" | "upcoming" | "completed" | "all">("dueToday");
  const [loading, setLoading] = useState(true);

  // Modal
  const [activeCustomer, setActiveCustomer] = useState<any>(null);
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);

  const loadFollowUps = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filterTab !== "all") params.append("filter", filterTab);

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
        if (!data.authenticated) {
          router.push("/login");
          return;
        }
        setCurrentUser(data.user);
      });
  }, [router]);

  useEffect(() => {
    if (currentUser) {
      loadFollowUps();
    }
  }, [currentUser, filterTab]);

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center font-mono text-xs text-slate-500 animate-pulse">
        Verifying sales representative session...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col lg:flex-row">
      <Sidebar user={currentUser} />

      <div className="flex-1 lg:pl-72 flex flex-col min-w-0">
        <Header
          title="My Follow-up Pipeline"
          subtitle="Keep commitments to customers, follow up on quotes, and close sales"
          user={currentUser}
        />

        <main className="p-6 lg:p-8 max-w-7xl w-full mx-auto flex flex-col gap-6">
          {/* Tab Filter Bar */}
          <div className="bg-white border border-outline-variant p-4 rounded-xl shadow-subtle flex items-center justify-between">
            <div className="inline-flex items-center rounded-lg border border-outline-crisp bg-surface p-1 text-xs">
              {[
                { id: "dueToday", label: "Due Today", icon: Clock },
                { id: "overdue", label: "Overdue", icon: AlertCircle },
                { id: "upcoming", label: "Upcoming", icon: Calendar },
                { id: "completed", label: "Completed History", icon: CheckCircle2 },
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

            <span className="text-xs font-mono text-slate-500">
              {followUps.length} follow-up task(s)
            </span>
          </div>

          {/* Follow-ups Table */}
          <div className="bg-white border border-outline-variant rounded-2xl shadow-subtle overflow-hidden">
            <div className="table-container">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface text-slate-600 font-mono uppercase text-[11px] border-b border-outline-variant">
                  <tr>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Last Contact Method</th>
                    <th className="py-3.5 px-4">Outcome</th>
                    <th className="py-3.5 px-4">Notes</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Follow-up Due</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500 font-mono">
                        Loading your follow-up tasks...
                      </td>
                    </tr>
                  ) : followUps.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500 font-mono">
                        No follow-up tasks in this view.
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
                          <td className="py-3.5 px-4">
                            <span className="px-2 py-0.5 rounded bg-surface border border-outline-variant text-[10px] font-mono text-slate-700">
                              {f.contactMethod}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-medium text-slate-900 max-w-xs">
                            {f.outcome}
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
                                    ? "text-amber-600 font-bold"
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
                              <a
                                href={`tel:${f.customer.phone}`}
                                className="p-1.5 rounded-lg bg-surface hover:bg-slate-200 text-slate-700"
                                title="Call Customer"
                              >
                                <PhoneCall className="w-3.5 h-3.5" />
                              </a>
                              <button
                                onClick={() => {
                                  setActiveCustomer(f.customer);
                                  setShowFollowUpModal(true);
                                }}
                                className="px-2.5 py-1 bg-primary hover:bg-primary-container text-white rounded text-[11px] font-medium shadow-sm"
                              >
                                Update Outcome
                              </button>
                              <Link
                                href={`/customers/${f.customer.id}`}
                                className="p-1.5 rounded-lg bg-surface hover:bg-slate-200 text-slate-700"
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
        <FollowUpModal
          isOpen={showFollowUpModal}
          onClose={() => {
            setShowFollowUpModal(false);
            setActiveCustomer(null);
          }}
          onSuccess={loadFollowUps}
          customer={activeCustomer}
        />
      )}
    </div>
  );
}
