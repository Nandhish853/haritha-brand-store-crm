"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import { StatusBadge } from "@/components/StatusBadge";
import { WhatsAppShareModal } from "@/components/WhatsAppShareModal";
import { Stage2CompletionModal } from "@/components/Stage2CompletionModal";
import {
  Layers,
  Search,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  MessageSquare,
  FileEdit,
  Sparkles,
} from "lucide-react";
import { formatDate, formatDateTime, PRODUCT_CATEGORIES } from "@/lib/utils";

export default function SalespersonVisitorsPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [visits, setVisits] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 25, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [productCategory, setProductCategory] = useState("");

  // Modals
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [showStage2Modal, setShowStage2Modal] = useState(false);
  const [selectedVisitId, setSelectedVisitId] = useState("");

  const loadVisits = async (page = 1) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "25",
      });
      if (search) params.append("search", search);
      if (productCategory) params.append("productCategory", productCategory);

      const res = await fetch(`/api/visitors?${params.toString()}`);
      const data = await res.json();
      if (data.visits) {
        setVisits(data.visits);
        setPagination(data.pagination);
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
          router.push("/salesperson/login");
          return;
        }
        setCurrentUser(data.user);
      })
      .catch(() => router.push("/salesperson/login"));
  }, [router]);

  useEffect(() => {
    if (currentUser) {
      loadVisits(1);
    }
  }, [currentUser, productCategory]);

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
          title="My Assigned Visitors"
          subtitle="Showroom customers specifically assigned to your retail follow-up portfolio"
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

        <main className="p-6 lg:p-8 max-w-7xl w-full mx-auto flex flex-col gap-6">
          {/* Search & Filter Bar */}
          <div className="bg-white border border-outline-variant p-4 rounded-xl shadow-subtle flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-1 items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && loadVisits(1)}
                  placeholder="Search name, phone, model number..."
                  className="w-full pl-9 pr-3 py-1.5 bg-surface border border-outline-crisp rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:border-primary shadow-sm"
                />
              </div>

              <select
                value={productCategory}
                onChange={(e) => setProductCategory(e.target.value)}
                className="px-3 py-1.5 bg-surface border border-outline-crisp rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:border-primary shadow-sm"
              >
                <option value="">All Categories</option>
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => loadVisits(1)}
                className="px-4 py-1.5 bg-primary text-white rounded-lg text-xs font-medium hover:bg-primary-container"
              >
                Search
              </button>

              <button
                onClick={() => setShowWhatsAppModal(true)}
                className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-medium flex items-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                <span>WhatsApp Link</span>
              </button>
            </div>
          </div>

          {/* Visitors Table */}
          <div className="bg-white border border-outline-variant rounded-2xl shadow-subtle overflow-hidden">
            <div className="table-container">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface text-slate-600 font-mono uppercase text-[11px] border-b border-outline-variant">
                  <tr>
                    <th className="py-3.5 px-4">Visitor ID</th>
                    <th className="py-3.5 px-4">Customer Name</th>
                    <th className="py-3.5 px-4">Mobile</th>
                    <th className="py-3.5 px-4">Stage / Category</th>
                    <th className="py-3.5 px-4">Budget / Requirements</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Visit Date</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-500 font-mono">
                        Loading your visitors...
                      </td>
                    </tr>
                  ) : visits.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-500 font-mono">
                        No visitors found matching your search.
                      </td>
                    </tr>
                  ) : (
                    visits.map((v) => (
                      <tr key={v.id} className="hover:bg-slate-50/50">
                        <td className="py-3.5 px-4 font-mono font-medium text-primary">
                          <Link href={`/salesperson/visitors/${v.id}`} className="hover:underline font-semibold">
                            {v.visitorId}
                          </Link>
                          {v.isRepeatVisit && (
                            <span className="ml-1.5 px-1.5 py-0.2 rounded text-[10px] bg-amber-50 text-amber-700 border border-amber-200">
                              Repeat
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <Link
                            href={`/customers/${v.customer.id}`}
                            className="font-semibold text-slate-900 hover:text-blue-600 block text-xs"
                          >
                            {v.customer.name}
                          </Link>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-600">
                          {v.customer.phone}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-medium text-slate-900 block">{v.productCategory}</span>
                            {v.stage === "STAGE_1" ? (
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                                Stage 1 Pending
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Stage 2
                              </span>
                            )}
                          </div>
                          {v.modelNumber && (
                            <span className="text-[11px] font-mono text-slate-500 block truncate max-w-xs">
                              {v.modelNumber}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          <div>{v.budget || v.budgetRange || "Budget not set"}</div>
                          {v.requirements && (
                            <p className="text-[11px] text-slate-400 line-clamp-1">{v.requirements}</p>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={v.customer.currentStatus} size="sm" />
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-500">
                          {formatDateTime(v.visitDate)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/salesperson/visitors/${v.id}`}
                              className="px-2.5 py-1 bg-primary hover:bg-primary-container text-white font-sans font-medium text-xs rounded transition-colors inline-flex items-center gap-1 shadow-sm"
                              title="Open Product Requirements & Sales Follow-up (Stage 2)"
                            >
                              <span>Stage 2 Details</span>
                            </Link>
                            <button
                              onClick={() => {
                                setSelectedVisitId(v.id);
                                setShowStage2Modal(true);
                              }}
                              className="px-2 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 font-sans font-medium text-xs rounded border border-blue-200 transition-colors cursor-pointer"
                              title="Quick Edit Stage 2 Modal"
                            >
                              Quick Edit
                            </button>
                            <Link
                              href={`/customers/${v.customer.id}`}
                              className="px-2 py-1 bg-surface hover:bg-slate-200 text-slate-700 rounded text-xs font-medium inline-flex items-center gap-1"
                              title="Customer Profile & 360 Timeline"
                            >
                              <span>Profile</span>
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-mono">
              <span>Showing {visits.length} of {pagination.total} visitors</span>
              <div className="flex items-center gap-2">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => loadVisits(pagination.page - 1)}
                  className="p-1 rounded border border-outline-variant disabled:opacity-30"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span>Page {pagination.page} of {pagination.totalPages || 1}</span>
                <button
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => loadVisits(pagination.page + 1)}
                  className="p-1 rounded border border-outline-variant disabled:opacity-30"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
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

      {showStage2Modal && selectedVisitId && (
        <Stage2CompletionModal
          isOpen={showStage2Modal}
          visitId={selectedVisitId}
          onClose={() => {
            setShowStage2Modal(false);
            setSelectedVisitId("");
          }}
          onSaved={() => loadVisits(pagination.page)}
          currentUser={currentUser}
        />
      )}
    </div>
  );
}
