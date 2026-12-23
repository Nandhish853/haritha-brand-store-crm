"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import { StatusBadge } from "@/components/StatusBadge";
import { ReassignModal } from "@/components/ReassignModal";
import {
  Layers,
  Search,
  Filter,
  Download,
  Calendar,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  ArrowUpRight,
  FolderSync,
  Clock,
  CheckCircle2,
  Phone,
  UserCheck,
} from "lucide-react";
import {
  formatDate,
  formatDateTime,
  PRODUCT_CATEGORIES,
} from "@/lib/utils";

export default function AdminVisitorsPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [visits, setVisits] = useState<any[]>([]);
  const [stores, setStores] = useState<any[]>([]);
  const [salespeople, setSalespeople] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 25, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [selectedCustomerForReassign, setSelectedCustomerForReassign] = useState<any>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [storeId, setStoreId] = useState("");
  const [salespersonId, setSalespersonId] = useState("");
  const [productCategory, setProductCategory] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [quickStatusFilter, setQuickStatusFilter] = useState("all");

  const loadVisits = async (page = 1) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "25",
      });
      if (search) params.append("search", search);
      if (storeId) params.append("storeId", storeId);
      if (salespersonId) params.append("salespersonId", salespersonId);
      if (productCategory) params.append("productCategory", productCategory);
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);
      if (quickStatusFilter !== "all") params.append("status", quickStatusFilter);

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
      loadVisits(1);
    }
  }, [currentUser, storeId, salespersonId, productCategory, startDate, endDate, quickStatusFilter]);

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center font-mono text-xs text-slate-500 animate-pulse">
        Verifying administrator session credentials...
      </div>
    );
  }

  const handleExport = () => {
    const params = new URLSearchParams({ type: "visitors" });
    if (storeId) params.append("storeId", storeId);
    if (salespersonId) params.append("salespersonId", salespersonId);
    if (productCategory) params.append("productCategory", productCategory);
    if (startDate) params.append("startDate", startDate);
    if (endDate) params.append("endDate", endDate);

    window.open(`/api/reports/export?${params.toString()}`, "_blank");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col lg:flex-row">
      <Sidebar user={currentUser} />

      <div className="flex-1 lg:pl-72 flex flex-col min-w-0">
        <Header
          title="Master Visitor Directory"
          subtitle="Chronological log of retail walk-in customer consultations and sales assignments"
          user={currentUser}
          actions={
            <button
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-surface-container-low hover:bg-surface-container text-on-surface border border-outline-variant font-medium text-xs rounded-lg shadow-subtle transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-primary" />
              <span>Export XLSX</span>
            </button>
          }
        />

        {/* Stitch Screen Header & Operational Actions */}
        <section className="w-full bg-surface-container-lowest border-b border-outline-variant px-6 lg:px-8 py-6 shadow-subtle">
          <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="flex flex-col max-w-2xl">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="font-mono text-[11px] uppercase tracking-wider text-primary font-semibold">
                  Catalogue Orchestration // Showroom Visitors
                </span>
                <span className="text-outline-variant">•</span>
                <span className="font-mono text-[11px] text-on-surface-variant">
                  Whitefield • Battarahalli • Basavanagudi
                </span>
              </div>
              <h2 className="font-headline text-2xl lg:text-3xl text-on-surface font-normal tracking-tight">
                Visitor Directory & Pipeline Management
              </h2>
              <p className="font-sans text-xs text-on-surface-variant leading-relaxed mt-1">
                Monitor walk-in visitor footfall, inspect assigned sales representatives, and audit follow-up velocity across all retail branches.
              </p>
            </div>

            {/* Action Control Group */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={handleExport}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-surface-container-low hover:bg-surface-container text-on-surface font-sans text-xs font-medium border border-outline-variant transition-all shadow-subtle"
              >
                <Download className="w-3.5 h-3.5 text-primary" />
                <span>Export Catalog (XLSX)</span>
              </button>
              <Link
                href="/register"
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary-container font-sans text-xs font-medium transition-all shadow-sm"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>+ Register New Visitor</span>
              </Link>
            </div>
          </div>
        </section>

        <main className="p-6 lg:p-8 max-w-7xl w-full mx-auto flex flex-col gap-6">
          {/* Micro-Telemetry Metrics Strip from Stitch */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/70 shadow-subtle flex items-center justify-between">
              <div className="flex flex-col">
                <span className="font-mono text-[11px] uppercase tracking-wider text-secondary">
                  Total Registrations
                </span>
                <span className="font-headline text-2xl text-primary font-normal leading-none mt-1">
                  {pagination.total}
                </span>
              </div>
              <div className="w-10 h-10 rounded-lg bg-surface-container-low flex items-center justify-center text-primary border border-outline-variant/50">
                <Layers className="w-5 h-5 text-primary" />
              </div>
            </div>

            <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/70 shadow-subtle flex items-center justify-between">
              <div className="flex flex-col">
                <span className="font-mono text-[11px] uppercase tracking-wider text-secondary">
                  Current View Set
                </span>
                <span className="font-headline text-2xl text-primary font-normal leading-none mt-1">
                  {visits.length}
                </span>
              </div>
              <div className="w-10 h-10 rounded-lg bg-surface-container-low flex items-center justify-center text-primary border border-outline-variant/50">
                <FolderSync className="w-5 h-5 text-surface-tint" />
              </div>
            </div>

            <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/70 shadow-subtle flex items-center justify-between">
              <div className="flex flex-col">
                <span className="font-mono text-[11px] uppercase tracking-wider text-secondary">
                  Branch Locations
                </span>
                <span className="font-headline text-2xl text-primary font-normal leading-none mt-1">
                  {stores.length || 3}
                </span>
              </div>
              <div className="w-10 h-10 rounded-lg bg-surface-container-low flex items-center justify-center text-primary border border-outline-variant/50">
                <Clock className="w-5 h-5 text-primary" />
              </div>
            </div>

            <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/70 shadow-subtle flex items-center justify-between">
              <div className="flex flex-col">
                <span className="font-mono text-[11px] uppercase tracking-wider text-secondary">
                  Sales Representatives
                </span>
                <span className="font-headline text-2xl text-primary font-normal leading-none mt-1">
                  {salespeople.length || 4}
                </span>
              </div>
              <div className="w-10 h-10 rounded-lg bg-surface-container-low flex items-center justify-center text-primary border border-outline-variant/50">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              </div>
            </div>
          </section>

          {/* Filter Controls & Sequence Strategy Toolbar from Stitch */}
          <div className="bg-surface-container-lowest border border-outline-variant p-4 rounded-xl shadow-subtle flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Quick Filter Chips */}
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-surface-container-low rounded-lg border border-outline-crisp">
                {[
                  { id: "all", label: `All Entries (${pagination.total})` },
                  { id: "New", label: "New Leads" },
                  { id: "Follow-up Scheduled", label: "Follow-ups" },
                  { id: "Purchased", label: "Purchased" },
                  { id: "Lost", label: "Lost" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setQuickStatusFilter(tab.id)}
                    className={`px-3 py-1 rounded text-xs font-mono transition-all font-medium ${
                      quickStatusFilter === tab.id
                        ? "bg-primary text-white shadow-sm"
                        : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Search Bar */}
              <div className="relative min-w-[240px] flex-1 sm:flex-initial">
                <Search className="w-3.5 h-3.5 text-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && loadVisits(1)}
                  placeholder="Search ID, customer, phone, model..."
                  className="w-full pl-8 pr-3 py-1.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs font-sans text-on-surface focus:outline-none focus:border-primary shadow-subtle"
                />
              </div>
            </div>

            {/* Dropdown Filters Row */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-outline-variant/50">
              <select
                value={storeId}
                onChange={(e) => setStoreId(e.target.value)}
                className="px-2.5 py-1.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs font-sans text-on-surface focus:outline-none focus:border-primary shadow-subtle"
              >
                <option value="">All Branches</option>
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} Branch
                  </option>
                ))}
              </select>

              <select
                value={salespersonId}
                onChange={(e) => setSalespersonId(e.target.value)}
                className="px-2.5 py-1.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs font-sans text-on-surface focus:outline-none focus:border-primary shadow-subtle"
              >
                <option value="">All Sales Representatives</option>
                {salespeople.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name}
                  </option>
                ))}
              </select>

              <select
                value={productCategory}
                onChange={(e) => setProductCategory(e.target.value)}
                className="px-2.5 py-1.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs font-sans text-on-surface focus:outline-none focus:border-primary shadow-subtle"
              >
                <option value="">All Appliance Categories</option>
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <button
                onClick={() => loadVisits(1)}
                className="px-3.5 py-1.5 bg-primary hover:bg-primary-container text-white rounded-lg text-xs font-sans font-medium transition-colors shadow-subtle"
              >
                Apply Filters
              </button>
            </div>
          </div>

          {/* Master Visitors Table in Stitch Style */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-subtle overflow-hidden">
            <div className="table-container">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-container-low text-secondary font-mono uppercase text-[11px] border-b border-outline-variant">
                  <tr>
                    <th className="py-3.5 px-4">Visitor ID</th>
                    <th className="py-3.5 px-4">Customer Details</th>
                    <th className="py-3.5 px-4">Branch Store</th>
                    <th className="py-3.5 px-4">Assigned Sales Rep</th>
                    <th className="py-3.5 px-4">Appliance Category</th>
                    <th className="py-3.5 px-4">Budget / Timeline</th>
                    <th className="py-3.5 px-4">Lead Status</th>
                    <th className="py-3.5 px-4">Visit Date</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-on-surface-variant font-mono">
                        Retrieving visitor database records...
                      </td>
                    </tr>
                  ) : visits.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-on-surface-variant font-mono">
                        No showroom visitor registrations found matching filters.
                      </td>
                    </tr>
                  ) : (
                    visits.map((v) => (
                      <tr key={v.id} className="hover:bg-surface-container-low/50 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-medium text-primary">
                          <Link href={`/customers/${v.customer.id}`} className="hover:underline flex items-center gap-1.5">
                            <span>{v.visitorId}</span>
                          </Link>
                          {v.isRepeatVisit && (
                            <span className="mt-1 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono bg-amber-50 text-amber-800 border border-amber-200">
                              Repeat Visit
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <Link
                            href={`/customers/${v.customer.id}`}
                            className="font-medium text-on-surface hover:text-primary block text-sm font-sans"
                          >
                            {v.customer.name}
                          </Link>
                          <span className="text-[11px] font-mono text-on-surface-variant">
                            {v.customer.phone}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-sans text-on-surface">{v.store?.name}</td>
                        <td className="py-3.5 px-4 font-sans text-on-surface">
                          {v.assignedSalesperson?.name || (
                            <span className="text-slate-400 font-mono">Unassigned</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-sans">
                          {v.products && v.products.length > 0 ? (
                            <div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-medium text-on-surface">
                                  {v.products[0].productCategory}
                                </span>
                                {v.products.length > 1 && (
                                  <span className="px-1.5 py-0.2 bg-blue-50 border border-blue-200 text-[10px] font-mono rounded text-blue-700 font-bold">
                                    +{v.products.length - 1} more
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] font-mono text-on-surface-variant block truncate max-w-xs">
                                {v.products.map((p: any) => p.modelRequirement).filter(Boolean).join(", ")}
                              </span>
                            </div>
                          ) : (
                            <div>
                              <span className="font-medium text-on-surface block">{v.productCategory}</span>
                              {v.modelNumber && (
                                <span className="text-[11px] font-mono text-on-surface-variant">
                                  {v.modelNumber}
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-on-surface-variant font-sans">
                          {v.estimatedValue ? (
                            <span className="font-semibold text-emerald-800 font-mono block">
                              ₹{v.estimatedValue.toLocaleString("en-IN")}
                            </span>
                          ) : (
                            <div>{v.budget || "—"}</div>
                          )}
                          <div className="text-[10px] font-mono text-slate-400">{v.purchaseTimeline || "—"}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={v.customer.currentStatus} size="sm" />
                        </td>
                        <td className="py-3.5 px-4 font-mono text-on-surface-variant">
                          {formatDate(v.visitDate)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedCustomerForReassign({
                                  id: v.customer.id,
                                  name: v.customer.name,
                                  currentSalesperson: v.assignedSalesperson?.name,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-surface-container-low hover:bg-surface-container text-slate-700 font-sans font-medium text-xs rounded border border-outline-variant transition-colors"
                              title="Reassign to another salesperson"
                            >
                              <UserCheck className="w-3 h-3 text-secondary" />
                              <span>Reassign</span>
                            </button>
                            <Link
                              href={`/customers/${v.customer.id}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-surface-container-low hover:bg-surface-container text-primary font-sans font-medium text-xs rounded border border-outline-variant transition-colors"
                            >
                              <span>Profile</span>
                              <ArrowUpRight className="w-3 h-3 text-secondary" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Toolbar */}
            {pagination.totalPages > 1 && (
              <div className="p-4 border-t border-outline-variant flex items-center justify-between text-xs font-mono text-on-surface-variant bg-surface-container-lowest">
                <span>
                  Showing Page {pagination.page} of {pagination.totalPages} ({pagination.total} entries)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    disabled={pagination.page <= 1}
                    onClick={() => loadVisits(pagination.page - 1)}
                    className="p-1.5 rounded border border-outline-crisp hover:bg-surface-container disabled:opacity-30"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => loadVisits(pagination.page + 1)}
                    className="p-1.5 rounded border border-outline-crisp hover:bg-surface-container disabled:opacity-30"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {selectedCustomerForReassign && (
        <ReassignModal
          isOpen={Boolean(selectedCustomerForReassign)}
          onClose={() => setSelectedCustomerForReassign(null)}
          onSuccess={() => {
            setSelectedCustomerForReassign(null);
            loadVisits(pagination.page);
          }}
          customer={selectedCustomerForReassign}
        />
      )}
    </div>
  );
}
