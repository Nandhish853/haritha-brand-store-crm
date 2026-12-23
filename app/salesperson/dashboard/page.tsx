"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { FollowUpModal } from "@/components/FollowUpModal";
import { PurchaseModal } from "@/components/PurchaseModal";
import { WhatsAppShareModal } from "@/components/WhatsAppShareModal";
import { Stage2CompletionModal } from "@/components/Stage2CompletionModal";
import { ChangePasswordModal } from "@/components/ChangePasswordModal";
import {
  Users,
  Layers,
  Clock,
  AlertCircle,
  TrendingUp,
  CheckCircle2,
  Phone,
  PhoneCall,
  Search,
  ArrowRight,
  UserPlus,
  ShoppingBag,
  ExternalLink,
  MessageSquare,
  ArrowUpRight,
  Store,
  KeyRound,
  FileEdit,
  Sparkles,
  UserX,
} from "lucide-react";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  CUSTOMER_STATUSES,
} from "@/lib/utils";

export default function SalespersonDashboardPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Search & Filter in Assigned Customers Table
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // Modals
  const [activeCustomerForModal, setActiveCustomerForModal] = useState<any>(null);
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);

  // Stage 2 Modal
  const [showStage2Modal, setShowStage2Modal] = useState(false);
  const [selectedVisitIdForStage2, setSelectedVisitIdForStage2] = useState<string>("");

  const fetchSalespersonData = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/dashboard/salesperson");
      const dashData = await res.json();
      setData(dashData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((authData) => {
        if (!authData.authenticated) {
          router.push("/salesperson/login");
          return;
        }
        setCurrentUser(authData.user);
      })
      .catch(() => router.push("/salesperson/login"));
  }, [router]);

  useEffect(() => {
    if (currentUser) {
      fetchSalespersonData();
    }
  }, [currentUser]);

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center font-mono text-xs text-on-surface-variant animate-pulse">
        Loading sales representative workspace...
      </div>
    );
  }

  const kpis = data?.kpis || {
    totalAssignedVisitors: 0,
    uniqueCustomers: 0,
    newVisitors: 0,
    pendingStage2Count: 0,
    dueTodayCount: 0,
    overdueCount: 0,
    completedFollowUpsCount: 0,
    purchasedCount: 0,
    convertedCount: 0,
    lostCount: 0,
    totalSalesRevenue: 0,
    personalConversionRate: 0,
  };

  const pendingSubmissions = data?.lists?.pendingSubmissions || [];

  // Filter assigned customers
  const filteredCustomers = (data?.lists?.assignedCustomers || []).filter((c: any) => {
    const matchesSearch =
      !search ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search) ||
      (c.visits?.[0]?.productCategory || "").toLowerCase().includes(search.toLowerCase());

    const matchesStatus = !statusFilter || c.currentStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="min-h-screen bg-background flex flex-col lg:flex-row">
      <Sidebar user={currentUser} />

      <div className="flex-1 lg:pl-72 flex flex-col min-w-0">
        <Header
          title={`Sales Workspace • ${currentUser.name}`}
          subtitle={`Personal Consultation Queue & Conversion Pipeline • Branch: ${currentUser.storeName || "Primary"}`}
          user={currentUser}
          actions={
            <button
              onClick={() => setShowWhatsAppModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-sans text-xs font-medium shadow-sm transition-colors cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 fill-white/20" />
              <span>Share Form on WhatsApp</span>
            </button>
          }
        />

        {/* Command & Telemetry Bar */}
        <section className="w-full bg-surface-container-lowest border-b border-outline-variant px-6 lg:px-8 py-5 shadow-subtle">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-outline font-semibold">
                  Haritha Enterprises // Sales Consultant Console
                </span>
                <span className="text-outline-variant">•</span>
                <span className="font-mono text-[11px] text-primary font-medium">
                  {currentUser.storeName || "Showroom Branch"}
                </span>
              </div>
              <h2 className="font-headline text-2xl lg:text-3xl text-on-surface font-normal tracking-tight">
                Welcome back, {currentUser.name}
              </h2>
              <div className="flex items-center gap-2 text-on-surface-variant font-sans text-xs">
                <Store className="w-3.5 h-3.5 text-surface-tint" />
                <span>Assigned Retail Node: {currentUser.storeName || "Branch"}</span>
                <span className="text-outline-variant">•</span>
                <span className="inline-flex items-center gap-1.5 text-primary font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Lead Sync: Active
                </span>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={() => setShowWhatsAppModal(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-sans text-xs font-medium transition-all shadow-sm cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Share Visitor Form on WhatsApp</span>
              </button>

              <Link
                href="/register"
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-primary hover:bg-primary-container text-white rounded-lg font-sans text-xs font-medium transition-all shadow-sm"
              >
                <UserPlus className="w-4 h-4" />
                <span>Register Walk-In</span>
              </Link>

              <button
                onClick={() => setShowChangePasswordModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-surface-container-low hover:bg-surface-container text-slate-700 border border-outline-variant rounded-lg text-xs font-medium transition-colors"
                title="Change Account Password"
              >
                <KeyRound className="w-3.5 h-3.5 text-slate-500" />
                <span>Password</span>
              </button>
            </div>
          </div>
        </section>

        <main className="p-6 lg:p-8 max-w-7xl w-full mx-auto flex flex-col gap-6">
          {/* Summary Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <StatCard
              title="Assigned Visitors"
              value={kpis.totalAssignedVisitors}
              subtitle="Total showroom records"
              icon={Layers}
            />

            <StatCard
              title="New Submissions"
              value={kpis.pendingStage2Count}
              subtitle="Stage 1 awaiting internal details"
              icon={Sparkles}
              badge={kpis.pendingStage2Count > 0 ? "STAGE 1 PENDING" : "CLEAR"}
              badgeColor={kpis.pendingStage2Count > 0 ? "amber" : "emerald"}
            />

            <StatCard
              title="Follow-ups Today"
              value={kpis.dueTodayCount}
              subtitle="Scheduled calls today"
              icon={Clock}
              badge={kpis.dueTodayCount > 0 ? "ACTION" : "CLEAR"}
              badgeColor={kpis.dueTodayCount > 0 ? "amber" : "emerald"}
            />

            <StatCard
              title="Overdue Follow-ups"
              value={kpis.overdueCount}
              subtitle="Pending callbacks"
              icon={AlertCircle}
              badge={kpis.overdueCount > 0 ? "URGENT" : "NONE"}
              badgeColor={kpis.overdueCount > 0 ? "rose" : "emerald"}
            />

            <StatCard
              title="Converted Customers"
              value={kpis.convertedCount}
              subtitle={`Conversion: ${kpis.personalConversionRate}%`}
              icon={ShoppingBag}
              badge="WON"
              badgeColor="emerald"
            />

            <StatCard
              title="Lost Opportunities"
              value={kpis.lostCount}
              subtitle="Closed / non-converted"
              icon={UserX}
              badgeColor="slate"
            />
          </div>

          {/* STAGE 1 PENDING SUBMISSIONS (TWO-STAGE WORKFLOW) */}
          {pendingSubmissions.length > 0 && (
            <div className="bg-amber-50/50 border border-amber-200 rounded-xl p-5 shadow-subtle flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                  <h3 className="font-headline font-semibold text-base text-amber-950">
                    New Customer Submissions (Awaiting Internal Details — Stage 1)
                  </h3>
                </div>
                <span className="font-mono text-xs text-amber-800 bg-amber-100 px-2 py-0.5 rounded font-semibold">
                  {pendingSubmissions.length} Submissions Awaiting Stage 2
                </span>
              </div>
              <p className="text-xs text-amber-800 font-sans">
                These customers completed their public visitor form via WhatsApp link. Open their record to fill in products, models, budget, and follow-ups.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
                {pendingSubmissions.map((sub: any) => (
                  <div
                    key={sub.id}
                    className="p-3.5 bg-white border border-amber-200 rounded-lg shadow-sm flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-headline font-semibold text-sm text-slate-900">
                          {sub.customer?.name}
                        </span>
                        <span className="font-mono text-[11px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                          {sub.visitorId}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 font-mono flex items-center gap-1 mb-1">
                        <Phone className="w-3 h-3 text-slate-400" />
                        <span>{sub.customer?.phone}</span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Timeline: <strong className="text-slate-700">{sub.purchaseTimeline || "—"}</strong> • Contact via:{" "}
                        <strong className="text-slate-700">{sub.customer?.preferredContact || "Call"}</strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/salesperson/visitors/${sub.id}`}
                        className="flex-1 py-2 bg-primary hover:bg-primary-container text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 shadow-sm transition-colors text-center"
                      >
                        <FileEdit className="w-3.5 h-3.5 text-blue-200" />
                        <span>Complete Details (Stage 2)</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedVisitIdForStage2(sub.id);
                          setShowStage2Modal(true);
                        }}
                        className="px-2.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg border border-slate-200 transition-colors cursor-pointer"
                        title="Quick Edit Modal"
                      >
                        Quick
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Today's Follow-up Action Queue */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-subtle overflow-hidden">
            <div className="px-6 py-4 border-b border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-headline font-normal text-xl text-on-surface">
                  Today's Priority Follow-up Queue
                </h3>
                <p className="text-xs text-on-surface-variant font-sans">
                  Customers awaiting phone call, WhatsApp outreach or in-store consultation today
                </p>
              </div>
              <span className="font-mono text-xs text-primary bg-surface-container-low px-2.5 py-1 rounded border border-outline-variant self-start sm:self-auto">
                {data?.lists?.dueTodayList?.length || 0} Scheduled For Today
              </span>
            </div>

            <div className="p-4">
              {(!data?.lists?.dueTodayList || data.lists.dueTodayList.length === 0) ? (
                <div className="py-8 text-center text-xs text-on-surface-variant font-mono">
                  No pending follow-ups scheduled for today. Great job keeping the queue updated!
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {data.lists.dueTodayList.map((f: any) => (
                    <div
                      key={f.id}
                      className="p-4 rounded-xl border border-outline-variant bg-surface-container-lowest hover:border-primary/40 shadow-subtle hover:shadow-card transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <Link
                            href={`/customers/${f.customer.id}`}
                            className="font-headline font-semibold text-sm text-on-surface hover:text-primary transition-colors"
                          >
                            {f.customer.name}
                          </Link>
                          <StatusBadge status={f.customer.currentStatus} size="sm" />
                        </div>

                        <div className="flex items-center gap-2 text-xs text-on-surface-variant font-mono mb-2">
                          <Phone className="w-3 h-3 text-secondary" />
                          <a href={`tel:${f.customer.phone}`} className="hover:underline">
                            {f.customer.phone}
                          </a>
                        </div>

                        <p className="text-xs text-on-surface-variant line-clamp-2 mb-3 bg-surface-container-low p-2 rounded border border-outline-variant/50">
                          {f.notes || "No previous notes."}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-outline-variant/60 gap-2">
                        <button
                          onClick={() => {
                            setActiveCustomerForModal(f.customer);
                            setShowFollowUpModal(true);
                          }}
                          className="flex-1 py-1.5 px-2 bg-primary hover:bg-primary-container text-white text-xs font-sans font-medium rounded-lg transition-colors flex items-center justify-center gap-1 shadow-subtle cursor-pointer"
                        >
                          <PhoneCall className="w-3 h-3" />
                          <span>Log Outcome</span>
                        </button>

                        <button
                          onClick={() => {
                            setActiveCustomerForModal(f.customer);
                            setShowPurchaseModal(true);
                          }}
                          className="py-1.5 px-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-sans font-medium rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                        >
                          <ShoppingBag className="w-3 h-3" />
                          <span>Won</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Assigned Customers Directory */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-subtle overflow-hidden">
            <div className="px-6 py-4 border-b border-outline-variant flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="font-headline font-normal text-xl text-on-surface">
                  Assigned Customer Portfolio
                </h3>
                <p className="text-xs text-on-surface-variant font-sans">
                  All active leads and accounts allocated to your sales profile
                </p>
              </div>

              {/* Search & Filter Controls */}
              <div className="flex items-center gap-3">
                <div className="relative min-w-[220px]">
                  <Search className="w-3.5 h-3.5 text-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search name, phone, product..."
                    className="w-full pl-8 pr-3 py-1.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs font-sans text-on-surface focus:outline-none focus:border-primary shadow-subtle"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-2.5 py-1.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs font-sans text-on-surface focus:outline-none focus:border-primary shadow-subtle"
                >
                  <option value="">All Statuses</option>
                  {CUSTOMER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="table-container">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-container-low text-secondary font-mono uppercase text-[11px] border-b border-outline-variant">
                  <tr>
                    <th className="py-3 px-4">Visitor / Customer</th>
                    <th className="py-3 px-4">Phone</th>
                    <th className="py-3 px-4">Interest / Stage</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Next Follow-up</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCustomers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-on-surface-variant font-mono text-xs">
                        No assigned customers match your criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredCustomers.map((c: any) => {
                      const latestVisit = c.visits?.[0];
                      const latestFollowUp = c.followUps?.[0];

                      return (
                        <tr key={c.id} className="hover:bg-surface-container-low/50 transition-colors">
                          <td className="py-3 px-4">
                            <Link
                              href={`/customers/${c.id}`}
                              className="font-medium text-on-surface hover:text-primary block text-sm font-sans"
                            >
                              {c.name}
                            </Link>
                            {latestVisit && (
                              <span className="text-[11px] font-mono text-primary font-medium">
                                {latestVisit.visitorId}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-mono text-on-surface-variant">
                            <a href={`tel:${c.phone}`} className="hover:underline">
                              {c.phone}
                            </a>
                          </td>
                          <td className="py-3 px-4 font-sans">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-medium text-on-surface">
                                {latestVisit?.productCategory || "Home Appliance"}
                              </span>
                              {latestVisit?.stage === "STAGE_1" ? (
                                <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-amber-50 text-amber-700 border border-amber-200">
                                  Stage 1
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  Stage 2
                                </span>
                              )}
                            </div>
                            {latestVisit?.modelNumber && (
                              <span className="block text-[11px] font-mono text-on-surface-variant">
                                {latestVisit.modelNumber}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <StatusBadge status={c.currentStatus} size="sm" />
                          </td>
                          <td className="py-3 px-4 font-mono">
                            {latestFollowUp?.nextFollowUpDate ? (
                              <span className="text-on-surface">
                                {formatDate(latestFollowUp.nextFollowUpDate)}
                              </span>
                            ) : (
                              <span className="text-slate-400">Not Scheduled</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {latestVisit && (
                                <button
                                  onClick={() => {
                                    setSelectedVisitIdForStage2(latestVisit.id);
                                    setShowStage2Modal(true);
                                  }}
                                  className="px-2.5 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-sans font-medium text-xs rounded border border-blue-200 transition-colors cursor-pointer"
                                  title="Complete or Update Stage 2 Details"
                                >
                                  Stage 2
                                </button>
                              )}
                              <button
                                onClick={() => {
                                  setActiveCustomerForModal(c);
                                  setShowFollowUpModal(true);
                                }}
                                className="px-2.5 py-1 bg-surface-container-low hover:bg-surface-container text-primary font-sans font-medium text-xs rounded border border-outline-variant transition-colors cursor-pointer"
                              >
                                Follow-up
                              </button>
                              <Link
                                href={`/customers/${c.id}`}
                                className="p-1 text-secondary hover:text-primary transition-colors"
                                title="Open Profile"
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

      {/* Modals */}
      {showWhatsAppModal && (
        <WhatsAppShareModal
          isOpen={showWhatsAppModal}
          onClose={() => setShowWhatsAppModal(false)}
          currentUser={currentUser}
        />
      )}

      {showStage2Modal && selectedVisitIdForStage2 && (
        <Stage2CompletionModal
          isOpen={showStage2Modal}
          visitId={selectedVisitIdForStage2}
          onClose={() => {
            setShowStage2Modal(false);
            setSelectedVisitIdForStage2("");
          }}
          onSaved={fetchSalespersonData}
          currentUser={currentUser}
        />
      )}

      {showChangePasswordModal && (
        <ChangePasswordModal
          isOpen={showChangePasswordModal}
          onClose={() => setShowChangePasswordModal(false)}
        />
      )}

      {showFollowUpModal && activeCustomerForModal && (
        <FollowUpModal
          isOpen={showFollowUpModal}
          customer={activeCustomerForModal}
          onClose={() => {
            setShowFollowUpModal(false);
            setActiveCustomerForModal(null);
          }}
          onSuccess={() => {
            setShowFollowUpModal(false);
            setActiveCustomerForModal(null);
            fetchSalespersonData();
          }}
        />
      )}

      {showPurchaseModal && activeCustomerForModal && (
        <PurchaseModal
          isOpen={showPurchaseModal}
          customer={activeCustomerForModal}
          onClose={() => {
            setShowPurchaseModal(false);
            setActiveCustomerForModal(null);
          }}
          onSuccess={() => {
            setShowPurchaseModal(false);
            setActiveCustomerForModal(null);
            fetchSalespersonData();
          }}
        />
      )}
    </div>
  );
}
