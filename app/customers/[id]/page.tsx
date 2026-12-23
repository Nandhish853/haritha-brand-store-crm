"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import { StatusBadge } from "@/components/StatusBadge";
import { FollowUpModal } from "@/components/FollowUpModal";
import { PurchaseModal } from "@/components/PurchaseModal";
import { ReassignModal } from "@/components/ReassignModal";
import { LostModal } from "@/components/LostModal";
import {
  User,
  Phone,
  Mail,
  Calendar,
  Building,
  Clock,
  MapPin,
  CheckCircle2,
  UserX,
  UserCheck,
  MessageCircle,
  IndianRupee,
  Layers,
  ArrowLeft,
  Edit,
  History,
  AlertCircle,
  PhoneCall,
} from "lucide-react";
import {
  formatDate,
  formatDateTime,
  formatCurrency,
  formatRelativeFollowUp,
} from "@/lib/utils";

export default function CustomerProfilePage({
  params,
}: {
  params: { id: string };
}) {
  const router = useRouter();
  const customerId = params.id;

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [customer, setCustomer] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Modals
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [showReassignModal, setShowReassignModal] = useState(false);
  const [showLostModal, setShowLostModal] = useState(false);

  // Active Tab for detail section
  const [activeTab, setActiveTab] = useState<"timeline" | "visits" | "followups" | "purchases" | "assignments">("timeline");

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [userRes, custRes] = await Promise.all([
        fetch("/api/auth/me"),
        fetch(`/api/customers/${customerId}`),
      ]);

      const userData = await userRes.json();
      if (!userData.authenticated) {
        router.push("/login");
        return;
      }
      setCurrentUser(userData.user);

      const custData = await custRes.json();
      if (!custRes.ok) {
        throw new Error(custData.error || "Failed to load customer profile");
      }
      setCustomer(custData.customer);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [customerId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center font-mono text-xs text-slate-500 animate-pulse">
        Loading customer record #{customerId}...
      </div>
    );
  }

  if (error || !customer) {
    return (
      <div className="min-h-screen bg-surface flex flex-col items-center justify-center p-4">
        <div className="bg-white border border-rose-200 p-6 rounded-2xl max-w-md w-full shadow-subtle text-center">
          <AlertCircle className="w-10 h-10 text-rose-600 mx-auto mb-3" />
          <h2 className="font-headline font-semibold text-lg text-on-surface mb-2">
            Access Error
          </h2>
          <p className="text-xs text-slate-600 mb-6">{error || "Customer profile could not be loaded."}</p>
          <button
            onClick={() => router.back()}
            className="px-4 py-2 bg-primary text-white text-xs font-medium rounded-lg"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  // Calculate next follow-up status
  const latestFollowUp = customer.followUps?.[0];
  const followUpTiming = latestFollowUp?.nextFollowUpDate
    ? formatRelativeFollowUp(latestFollowUp.nextFollowUpDate)
    : null;

  const totalSpent = customer.sales?.reduce((sum: number, s: any) => sum + s.amount, 0) || 0;

  // Combine interactions into a unified timeline
  const timelineEvents: any[] = [];

  customer.visits?.forEach((v: any) => {
    const prodDesc = v.products && v.products.length > 0
      ? v.products.map((p: any) => `${p.productCategory}: ${p.modelRequirement}`).join(" | ")
      : `${v.productCategory}${v.modelNumber ? ` (${v.modelNumber})` : ""}`;

    const quoteInfo = v.quotationShared
      ? `\nQuotation: ${v.quotationNumber || "Shared"}${v.quotationAmount ? ` (₹${v.quotationAmount.toLocaleString("en-IN")})` : ""}`
      : "";

    timelineEvents.push({
      type: "visit",
      date: new Date(v.visitDate),
      title: `${v.isRepeatVisit ? "Repeat" : "Initial"} Store Visit — ${prodDesc}`,
      subtitle: `Store: ${v.store?.name} • Visitor ID: ${v.visitorId}`,
      details: `${v.remarks ? `Remarks: ${v.remarks}\n` : ""}${v.estimatedValue ? `Estimated Value: ₹${v.estimatedValue.toLocaleString("en-IN")} | ` : ""}Timeline: ${v.purchaseTimeline || "N/A"}${quoteInfo}${v.notes && v.notes !== v.remarks ? `\nNotes: ${v.notes}` : ""}`,
      badge: v.products?.[0]?.productCategory || v.productCategory,
      rep: v.assignedSalesperson?.name,
    });
  });

  customer.followUps?.forEach((f: any) => {
    timelineEvents.push({
      type: "followup",
      date: new Date(f.createdAt),
      title: `Follow-up (${f.contactMethod}): ${f.outcome}`,
      subtitle: `By: ${f.salesperson?.name} • Status at call: ${f.statusAtFollowUp}`,
      details: f.notes + (f.nextFollowUpDate ? `\nNext Follow-up Scheduled: ${formatDate(f.nextFollowUpDate)}` : ""),
      badge: f.contactMethod,
      rep: f.salesperson?.name,
      nextDate: f.nextFollowUpDate,
    });
  });

  customer.sales?.forEach((s: any) => {
    timelineEvents.push({
      type: "sale",
      date: new Date(s.purchaseDate),
      title: `Appliance Purchased: ${s.productSold} (${formatCurrency(s.amount)})`,
      subtitle: `Store: ${s.store?.name} • Invoice: ${s.invoiceNumber || "N/A"}`,
      details: s.notes || "Customer successfully converted into sale.",
      badge: "PURCHASED",
      rep: s.salesperson?.name,
    });
  });

  customer.assignmentHistory?.forEach((a: any) => {
    timelineEvents.push({
      type: "assignment",
      date: new Date(a.createdAt),
      title: `Salesperson Reassigned: ${a.newSalesperson?.name}`,
      subtitle: `Previous: ${a.previousSalesperson?.name || "None"} • Assigned by: ${a.assignedBy?.name}`,
      details: a.reason ? `Reason: ${a.reason}` : "Salesperson reassignment",
      badge: "REASSIGNED",
    });
  });

  timelineEvents.sort((a, b) => b.date.getTime() - a.date.getTime());

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center font-mono text-xs text-slate-500 animate-pulse">
        Verifying user credentials...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col lg:flex-row">
      <Sidebar user={currentUser} />

      <div className="flex-1 lg:pl-72 flex flex-col min-w-0">
        <Header
          title={customer.name}
          subtitle={`Customer Record • Phone: ${customer.phone}`}
          user={currentUser}
          actions={
            <button
              onClick={() => router.back()}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-surface hover:bg-slate-100 text-slate-700 border border-outline-variant font-medium text-xs rounded-lg transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          }
        />

        <main className="p-6 lg:p-8 max-w-7xl w-full mx-auto flex flex-col gap-6">
          {/* Top Profile Summary Card */}
          <div className="bg-white border border-outline-variant rounded-2xl shadow-subtle p-6 relative overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-primary via-blue-700 to-amber-500 absolute top-0 left-0 right-0" />
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pt-2">
              {/* Left Identity & Contact */}
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-2xl bg-primary text-white flex items-center justify-center font-headline text-2xl font-bold shadow-md">
                  {customer.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <h2 className="font-headline font-semibold text-2xl text-on-surface">
                      {customer.name}
                    </h2>
                    <StatusBadge status={customer.currentStatus} />
                    {customer.currentStatus === "Lost" && customer.lostReason && (
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700">
                        Reason: {customer.lostReason}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-slate-600 font-sans">
                    <a
                      href={`tel:${customer.phone}`}
                      className="inline-flex items-center gap-1.5 font-mono text-slate-800 hover:text-blue-600 font-medium"
                    >
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>{customer.phone}</span>
                    </a>
                    {customer.alternatePhone && (
                      <span className="inline-flex items-center gap-1.5 font-mono text-slate-600 text-xs">
                        <span className="text-[10px] uppercase font-mono text-slate-400">Alt:</span>
                        <span>{customer.alternatePhone}</span>
                      </span>
                    )}
                    {customer.email && (
                      <a
                        href={`mailto:${customer.email}`}
                        className="inline-flex items-center gap-1.5 text-slate-800 hover:text-blue-600"
                      >
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        <span>{customer.email}</span>
                      </a>
                    )}
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Building className="w-3.5 h-3.5 text-slate-400" />
                      <span>{customer.store?.name}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        Rep: <strong className="text-slate-700">{customer.assignedSalesperson?.name || "Unassigned"}</strong>
                      </span>
                    </span>
                  </div>

                  {(customer.siteAddress || customer.architect || customer.kitchenVendor || customer.builderProject) && (
                    <div className="flex flex-wrap items-center gap-3 mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-600">
                      {customer.siteAddress && (
                        <span className="inline-flex items-center gap-1 text-slate-700 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          <span>Site: {customer.siteAddress}</span>
                        </span>
                      )}
                      {customer.architect && (
                        <span className="inline-flex items-center gap-1 text-slate-700 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                          <span>Architect: <strong>{customer.architect}</strong></span>
                        </span>
                      )}
                      {customer.kitchenVendor && (
                        <span className="inline-flex items-center gap-1 text-slate-700 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                          <span>Kitchen: <strong>{customer.kitchenVendor}</strong></span>
                        </span>
                      )}
                      {customer.builderProject && (
                        <span className="inline-flex items-center gap-1 text-slate-700 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                          <span>Project: <strong>{customer.builderProject}</strong></span>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons Hub */}
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`tel:${customer.phone}`}
                  className="px-3.5 py-2 rounded-lg bg-surface hover:bg-slate-100 text-slate-700 border border-outline-variant font-medium text-xs flex items-center gap-1.5 shadow-sm transition-colors"
                >
                  <PhoneCall className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Call</span>
                </a>

                <a
                  href={`https://wa.me/91${customer.phone.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-medium text-xs flex items-center gap-1.5 shadow-sm transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                  <span>WhatsApp</span>
                </a>

                <button
                  onClick={() => setShowFollowUpModal(true)}
                  className="px-3.5 py-2 rounded-lg bg-primary hover:bg-primary-container text-white font-medium text-xs flex items-center gap-1.5 shadow-sm transition-colors"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Log Follow-up</span>
                </button>

                {customer.currentStatus !== "Purchased" && (
                  <button
                    onClick={() => setShowPurchaseModal(true)}
                    className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-medium text-xs flex items-center gap-1.5 shadow-sm transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mark Purchased</span>
                  </button>
                )}

                {customer.currentStatus !== "Lost" && customer.currentStatus !== "Purchased" && (
                  <button
                    onClick={() => setShowLostModal(true)}
                    className="px-3.5 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-medium text-xs flex items-center gap-1.5 transition-colors"
                  >
                    <UserX className="w-3.5 h-3.5" />
                    <span>Mark Lost</span>
                  </button>
                )}

                {currentUser.role === "ADMIN" && (
                  <button
                    onClick={() => setShowReassignModal(true)}
                    className="px-3.5 py-2 rounded-lg bg-surface hover:bg-slate-100 text-slate-700 border border-outline-variant font-medium text-xs flex items-center gap-1.5 transition-colors"
                  >
                    <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                    <span>Reassign</span>
                  </button>
                )}
              </div>
            </div>

            {/* Quick KPI Bar under header */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-5 border-t border-slate-100 text-xs">
              <div>
                <span className="text-slate-500 font-mono uppercase block text-[10px]">
                  Total Showroom Visits
                </span>
                <span className="text-base font-semibold text-on-surface">
                  {customer.visits?.length || 0} Visits
                </span>
              </div>
              <div>
                <span className="text-slate-500 font-mono uppercase block text-[10px]">
                  Follow-ups Logged
                </span>
                <span className="text-base font-semibold text-on-surface">
                  {customer.followUps?.length || 0} Contacts
                </span>
              </div>
              <div>
                <span className="text-slate-500 font-mono uppercase block text-[10px]">
                  Total Revenue Generated
                </span>
                <span className="text-base font-semibold text-emerald-700">
                  {formatCurrency(totalSpent)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 font-mono uppercase block text-[10px]">
                  Next Follow-up Due
                </span>
                {followUpTiming ? (
                  <span
                    className={`font-semibold ${
                      followUpTiming.isOverdue
                        ? "text-rose-600"
                        : followUpTiming.isDueToday
                        ? "text-amber-600 font-bold"
                        : "text-slate-700"
                    }`}
                  >
                    {followUpTiming.text}
                  </span>
                ) : (
                  <span className="text-slate-400">None Scheduled</span>
                )}
              </div>
            </div>
          </div>

          {/* Navigation Tabs for Profile Deep Dive */}
          <div className="flex items-center gap-2 border-b border-outline-variant">
            {[
              { id: "timeline", label: "Unified Interaction Timeline", count: timelineEvents.length },
              { id: "visits", label: "Store Visits", count: customer.visits?.length || 0 },
              { id: "followups", label: "Follow-up Log", count: customer.followUps?.length || 0 },
              { id: "purchases", label: "Purchases & Invoices", count: customer.sales?.length || 0 },
              { id: "assignments", label: "Assignment History", count: customer.assignmentHistory?.length || 0 },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-3 px-4 text-xs font-medium border-b-2 transition-all flex items-center gap-2 ${
                  activeTab === tab.id
                    ? "border-primary text-primary font-semibold"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <span>{tab.label}</span>
                <span className="px-1.5 py-0.5 rounded-full bg-slate-100 text-[10px] text-slate-600 font-mono">
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* TAB 1: Unified Chronological Timeline */}
          {activeTab === "timeline" && (
            <div className="bg-white border border-outline-variant rounded-2xl shadow-subtle p-6">
              <h3 className="font-headline font-semibold text-lg text-on-surface mb-6 flex items-center gap-2">
                <History className="w-5 h-5 text-primary" />
                <span>Complete Customer Interaction Journey</span>
              </h3>

              {timelineEvents.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500 font-mono">
                  No interactions recorded yet.
                </div>
              ) : (
                <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  {timelineEvents.map((evt, idx) => (
                    <div key={idx} className="relative flex items-start gap-4">
                      {/* Node Dot */}
                      <div
                        className={`absolute -left-6 top-1 w-4 h-4 rounded-full border-2 border-white shadow-sm flex items-center justify-center ${
                          evt.type === "sale"
                            ? "bg-emerald-600 ring-4 ring-emerald-50"
                            : evt.type === "visit"
                            ? "bg-blue-600 ring-4 ring-blue-50"
                            : evt.type === "assignment"
                            ? "bg-purple-600 ring-4 ring-purple-50"
                            : "bg-slate-700 ring-4 ring-slate-50"
                        }`}
                      />

                      <div className="flex-1 bg-surface border border-outline-variant/80 rounded-xl p-4 shadow-subtle">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                          <h4 className="font-headline font-medium text-sm text-on-surface">
                            {evt.title}
                          </h4>
                          <span className="text-[11px] font-mono text-slate-500">
                            {formatDateTime(evt.date)}
                          </span>
                        </div>

                        <div className="text-xs text-slate-500 mb-2 font-mono">
                          {evt.subtitle}
                        </div>

                        <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed font-sans">
                          {evt.details}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Visits */}
          {activeTab === "visits" && (
            <div className="bg-white border border-outline-variant rounded-2xl shadow-subtle overflow-hidden">
              <div className="px-6 py-4 border-b border-outline-variant flex items-center justify-between">
                <h3 className="font-headline font-semibold text-base text-on-surface">
                  Showroom Visits Directory
                </h3>
              </div>
              <div className="table-container">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface text-slate-600 font-mono uppercase text-[11px] border-b border-outline-variant">
                    <tr>
                      <th className="py-3 px-4">Visitor ID</th>
                      <th className="py-3 px-4">Store</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Model #</th>
                      <th className="py-3 px-4">Budget</th>
                      <th className="py-3 px-4">Timeline</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {customer.visits?.map((v: any) => (
                      <tr key={v.id} className="hover:bg-slate-50/50">
                        <td className="py-3 px-4 font-mono font-medium text-primary">
                          {v.visitorId}
                        </td>
                        <td className="py-3 px-4">{v.store?.name}</td>
                        <td className="py-3 px-4 font-medium">
                          {v.products && v.products.length > 0 ? (
                            <div>
                              <span>{v.products[0].productCategory}</span>
                              {v.products.length > 1 && (
                                <span className="ml-1 text-[10px] font-mono text-blue-700 bg-blue-50 px-1 py-0.2 rounded border border-blue-200">
                                  +{v.products.length - 1} more
                                </span>
                              )}
                            </div>
                          ) : (
                            v.productCategory
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono max-w-xs truncate">
                          {v.products && v.products.length > 0
                            ? v.products.map((p: any) => p.modelRequirement).filter(Boolean).join("; ")
                            : v.modelNumber || "—"}
                        </td>
                        <td className="py-3 px-4">{v.budget || "—"}</td>
                        <td className="py-3 px-4">{v.purchaseTimeline || "—"}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono ${
                              v.isRepeatVisit
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-blue-50 text-blue-700 border border-blue-200"
                            }`}
                          >
                            {v.isRepeatVisit ? "Repeat" : "First Time"}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-500">
                          {formatDateTime(v.visitDate)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: Follow-ups */}
          {activeTab === "followups" && (
            <div className="bg-white border border-outline-variant rounded-2xl shadow-subtle p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="font-headline font-semibold text-base text-on-surface">
                  Follow-up Communication History
                </h3>
                <button
                  onClick={() => setShowFollowUpModal(true)}
                  className="px-3 py-1.5 bg-primary text-white text-xs font-medium rounded-lg"
                >
                  + Add Interaction
                </button>
              </div>

              <div className="space-y-4">
                {customer.followUps?.map((f: any) => (
                  <div
                    key={f.id}
                    className="p-4 rounded-xl border border-outline-variant bg-surface"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-primary text-white rounded text-[10px] font-mono">
                          {f.contactMethod}
                        </span>
                        <span className="font-medium text-sm text-on-surface">
                          {f.outcome}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-slate-500">
                        {formatDateTime(f.createdAt)}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed mb-3">
                      {f.notes}
                    </p>

                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 pt-2 border-t border-slate-200/60">
                      <span>Logged by: {f.salesperson?.name}</span>
                      <span>
                        Next Follow-up: {f.nextFollowUpDate ? formatDate(f.nextFollowUpDate) : "None scheduled"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: Purchases */}
          {activeTab === "purchases" && (
            <div className="bg-white border border-outline-variant rounded-2xl shadow-subtle p-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                <h3 className="font-headline font-semibold text-base text-on-surface">
                  Purchases & Invoices
                </h3>
                <button
                  onClick={() => setShowPurchaseModal(true)}
                  className="px-3 py-1.5 bg-emerald-700 text-white text-xs font-medium rounded-lg"
                >
                  + Record Purchase
                </button>
              </div>

              {customer.sales?.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500 font-mono">
                  No purchases recorded yet for this customer.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {customer.sales?.map((s: any) => (
                    <div
                      key={s.id}
                      className="p-5 rounded-xl border border-emerald-200 bg-emerald-50/40 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between">
                          <div>
                            <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-800">
                              {s.category}
                            </span>
                            <h4 className="font-headline font-semibold text-lg text-emerald-950">
                              {s.productSold}
                            </h4>
                          </div>
                          <span className="text-base font-bold font-mono text-emerald-800">
                            {formatCurrency(s.amount)}
                          </span>
                        </div>

                        {s.invoiceNumber && (
                          <div className="mt-2 text-xs font-mono text-emerald-900">
                            Invoice: <strong className="font-semibold">{s.invoiceNumber}</strong>
                          </div>
                        )}

                        {s.notes && (
                          <p className="mt-2 text-xs text-slate-600 font-sans">
                            {s.notes}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 pt-3 border-t border-emerald-200/80 flex items-center justify-between text-[11px] font-mono text-slate-500">
                        <span>Date: {formatDate(s.purchaseDate)}</span>
                        <span>Sold by: {s.salesperson?.name}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: Assignments */}
          {activeTab === "assignments" && (
            <div className="bg-white border border-outline-variant rounded-2xl shadow-subtle p-6">
              <h3 className="font-headline font-semibold text-base text-on-surface mb-4">
                Salesperson Assignment History
              </h3>
              <div className="space-y-3">
                {customer.assignmentHistory?.map((a: any) => (
                  <div
                    key={a.id}
                    className="p-3.5 rounded-xl bg-surface border border-outline-variant text-xs flex items-center justify-between"
                  >
                    <div>
                      <div className="font-semibold text-slate-800">
                        {a.previousSalesperson ? `${a.previousSalesperson.name} → ` : "Initial Assignment → "}
                        <span className="text-primary">{a.newSalesperson?.name}</span>
                      </div>
                      <div className="text-slate-500 text-[11px] mt-0.5">
                        {a.reason || "Reassigned"} • Authorized by: {a.assignedBy?.name}
                      </div>
                    </div>
                    <span className="font-mono text-slate-400 text-[11px]">
                      {formatDateTime(a.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Modals */}
      <FollowUpModal
        isOpen={showFollowUpModal}
        onClose={() => setShowFollowUpModal(false)}
        onSuccess={loadData}
        customer={customer}
      />

      <PurchaseModal
        isOpen={showPurchaseModal}
        onClose={() => setShowPurchaseModal(false)}
        onSuccess={loadData}
        customer={customer}
      />

      <ReassignModal
        isOpen={showReassignModal}
        onClose={() => setShowReassignModal(false)}
        onSuccess={loadData}
        customer={{
          id: customer.id,
          name: customer.name,
          currentSalesperson: customer.assignedSalesperson?.name,
        }}
      />

      <LostModal
        isOpen={showLostModal}
        onClose={() => setShowLostModal(false)}
        onSuccess={loadData}
        customer={customer}
      />
    </div>
  );
}
