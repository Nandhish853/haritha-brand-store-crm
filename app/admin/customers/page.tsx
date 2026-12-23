"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import { StatusBadge } from "@/components/StatusBadge";
import {
  Users,
  Search,
  Filter,
  Download,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Phone,
  ArrowUpRight,
  UserPlus,
} from "lucide-react";
import {
  formatDate,
  formatCurrency,
  CUSTOMER_STATUSES,
} from "@/lib/utils";

export default function AdminCustomersPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [customers, setCustomers] = useState<any[]>([]);
  const [stores, setStores] = useState<any[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 25, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [storeId, setStoreId] = useState("");

  const loadCustomers = async (page = 1) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "25",
      });
      if (search) params.append("search", search);
      if (status) params.append("status", status);
      if (storeId) params.append("storeId", storeId);

      const res = await fetch(`/api/customers?${params.toString()}`);
      const data = await res.json();
      if (data.customers) {
        setCustomers(data.customers);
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
  }, [router]);

  useEffect(() => {
    if (currentUser) {
      loadCustomers(1);
    }
  }, [currentUser, status, storeId]);

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center font-mono text-xs text-slate-500 animate-pulse">
        Verifying administrator session credentials...
      </div>
    );
  }

  const handleExport = () => {
    const params = new URLSearchParams({ type: "customers" });
    if (storeId) params.append("storeId", storeId);
    if (status) params.append("status", status);
    window.open(`/api/reports/export?${params.toString()}`, "_blank");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col lg:flex-row">
      <Sidebar user={currentUser} />

      <div className="flex-1 lg:pl-72 flex flex-col min-w-0">
        <Header
          title="Master Customer Directory"
          subtitle="Comprehensive registry of all retail client profiles and interaction history"
          user={currentUser}
          actions={
            <button
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-surface-container-low hover:bg-surface-container text-on-surface border border-outline-variant font-medium text-xs rounded-lg shadow-subtle transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-primary" />
              <span>Export Customers XLSX</span>
            </button>
          }
        />

        {/* Stitch Header Banner */}
        <section className="w-full bg-surface-container-lowest border-b border-outline-variant px-6 lg:px-8 py-6 shadow-subtle">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-col">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-[11px] uppercase tracking-wider text-primary font-semibold">
                  Customer Master Directory // Client Accounts
                </span>
                <span className="text-outline-variant">•</span>
                <span className="font-mono text-[11px] text-on-surface-variant">
                  {pagination.total} Registered Accounts
                </span>
              </div>
              <h2 className="font-headline text-2xl lg:text-3xl text-on-surface font-normal tracking-tight">
                Customer Profiles & Relationship History
              </h2>
            </div>

            <Link
              href="/register"
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary-container text-white font-sans font-medium text-xs rounded-lg shadow-sm transition-all self-start sm:self-auto"
            >
              <UserPlus className="w-4 h-4" />
              <span>Register New Client</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-blue-300" />
            </Link>
          </div>
        </section>

        <main className="p-6 lg:p-8 max-w-7xl w-full mx-auto flex flex-col gap-6">
          {/* Filter Bar in Stitch Style */}
          <div className="bg-surface-container-lowest border border-outline-variant p-4 rounded-xl shadow-subtle flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            <div className="flex flex-1 items-center gap-3 flex-wrap">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-3.5 h-3.5 text-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && loadCustomers(1)}
                  placeholder="Search name, phone, email..."
                  className="w-full pl-8 pr-3 py-1.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs font-sans text-on-surface focus:outline-none focus:border-primary shadow-subtle"
                />
              </div>

              <select
                value={storeId}
                onChange={(e) => setStoreId(e.target.value)}
                className="px-3 py-1.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs font-sans text-on-surface focus:outline-none focus:border-primary shadow-subtle"
              >
                <option value="">All Branches</option>
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} Branch
                  </option>
                ))}
              </select>

              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="px-3 py-1.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs font-sans text-on-surface focus:outline-none focus:border-primary shadow-subtle"
              >
                <option value="">All Customer Statuses</option>
                {CUSTOMER_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => loadCustomers(1)}
              className="px-4 py-1.5 bg-primary text-white rounded-lg text-xs font-sans font-medium hover:bg-primary-container shadow-subtle"
            >
              Filter
            </button>
          </div>

          {/* Customer Table in Stitch Style */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-subtle overflow-hidden">
            <div className="table-container">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-container-low text-secondary font-mono uppercase text-[11px] border-b border-outline-variant">
                  <tr>
                    <th className="py-3.5 px-4">Customer Name</th>
                    <th className="py-3.5 px-4">Mobile</th>
                    <th className="py-3.5 px-4">Branch</th>
                    <th className="py-3.5 px-4">Assigned Salesperson</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Visits</th>
                    <th className="py-3.5 px-4">Follow-ups</th>
                    <th className="py-3.5 px-4">Latest Interaction</th>
                    <th className="py-3.5 px-4 text-right">Profile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-on-surface-variant font-mono">
                        Retrieving customer records...
                      </td>
                    </tr>
                  ) : customers.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-on-surface-variant font-mono">
                        No customer profiles found matching filters.
                      </td>
                    </tr>
                  ) : (
                    customers.map((c) => (
                      <tr key={c.id} className="hover:bg-surface-container-low/50 transition-colors">
                        <td className="py-3.5 px-4">
                          <Link
                            href={`/customers/${c.id}`}
                            className="font-medium text-on-surface hover:text-primary block text-sm font-sans"
                          >
                            {c.name}
                          </Link>
                          {c.email && (
                            <span className="text-[11px] font-mono text-on-surface-variant block truncate max-w-[160px]">
                              {c.email}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-on-surface-variant">
                          <a href={`tel:${c.phone}`} className="hover:underline">
                            {c.phone}
                          </a>
                        </td>
                        <td className="py-3.5 px-4 font-sans text-on-surface">{c.store?.name}</td>
                        <td className="py-3.5 px-4 font-sans text-on-surface">
                          {c.assignedSalesperson?.name || (
                            <span className="text-slate-400 font-mono">Unassigned</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusBadge status={c.currentStatus} size="sm" />
                        </td>
                        <td className="py-3.5 px-4 font-mono font-medium">
                          {c._count.visits}
                        </td>
                        <td className="py-3.5 px-4 font-mono">
                          {c._count.followUps}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-on-surface-variant">
                          {c.followUps?.[0]
                            ? formatDate(c.followUps[0].createdAt)
                            : c.visits?.[0]
                            ? formatDate(c.visits[0].visitDate)
                            : formatDate(c.updatedAt)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Link
                            href={`/customers/${c.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-surface-container-low hover:bg-surface-container text-primary font-sans font-medium text-xs rounded border border-outline-variant transition-colors"
                          >
                            <span>Profile</span>
                            <ArrowUpRight className="w-3 h-3 text-secondary" />
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Bar */}
            <div className="p-4 border-t border-outline-variant flex items-center justify-between text-xs text-on-surface-variant font-mono bg-surface-container-lowest">
              <span>
                Showing {customers.length} of {pagination.total} customer profiles
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => loadCustomers(pagination.page - 1)}
                  className="p-1.5 rounded border border-outline-crisp disabled:opacity-30 hover:bg-surface-container"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span>
                  Page {pagination.page} of {pagination.totalPages || 1}
                </span>
                <button
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => loadCustomers(pagination.page + 1)}
                  className="p-1.5 rounded border border-outline-crisp disabled:opacity-30 hover:bg-surface-container"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
