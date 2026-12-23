"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import {
  FileSpreadsheet,
  Download,
  Filter,
  Calendar,
  Layers,
  Users,
  Clock,
  TrendingUp,
  Store,
  Briefcase,
  AlertCircle,
  ShoppingBag,
  ArrowUpRight,
  Database,
} from "lucide-react";
import { PRODUCT_CATEGORIES, CUSTOMER_STATUSES, formatCurrency } from "@/lib/utils";

export default function ReportsPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [reportType, setReportType] = useState("visitors");
  const [stores, setStores] = useState<any[]>([]);
  const [salespeople, setSalespeople] = useState<any[]>([]);

  // Filter state
  const [storeId, setStoreId] = useState("");
  const [salespersonId, setSalespersonId] = useState("");
  const [productCategory, setProductCategory] = useState("");
  const [status, setStatus] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Report Preview Data
  const [reportData, setReportData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const reportTypes = [
    { id: "visitors", label: "Visitor Registration Log", icon: Layers, desc: "Detailed log of every showroom walk-in" },
    { id: "customers", label: "Master Customer Directory", icon: Users, desc: "Profiles, total visits, and purchases" },
    { id: "followups", label: "Follow-up Activity Log", icon: Clock, desc: "Interactions, call outcomes, and scheduled dates" },
    { id: "overdue", label: "Overdue Follow-ups Queue", icon: AlertCircle, desc: "Consultations needing immediate contact" },
    { id: "salesperson_performance", label: "Salesperson Performance", icon: Briefcase, desc: "Allocations, interactions, sales and conversions" },
    { id: "store_performance", label: "Store Branch Performance", icon: Store, desc: "Location-wise traffic and revenue comparison" },
    { id: "sales_conversions", label: "Sales & Purchases Report", icon: ShoppingBag, desc: "Booked transactions and appliance revenue" },
  ];

  const fetchReport = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ type: reportType });
      if (storeId) params.append("storeId", storeId);
      if (salespersonId) params.append("salespersonId", salespersonId);
      if (productCategory) params.append("productCategory", productCategory);
      if (status) params.append("status", status);
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);

      const res = await fetch(`/api/reports?${params.toString()}`);
      const data = await res.json();
      setReportData(data);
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
      fetchReport();
    }
  }, [currentUser, reportType, storeId, salespersonId, productCategory, status, startDate, endDate]);

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center font-mono text-xs text-slate-500 animate-pulse">
        Verifying administrator session credentials...
      </div>
    );
  }

  const handleExportXLSX = () => {
    const params = new URLSearchParams({ type: reportType });
    if (storeId) params.append("storeId", storeId);
    if (salespersonId) params.append("salespersonId", salespersonId);
    if (productCategory) params.append("productCategory", productCategory);
    if (status) params.append("status", status);
    if (startDate) params.append("startDate", startDate);
    if (endDate) params.append("endDate", endDate);

    window.open(`/api/reports/export?${params.toString()}`, "_blank");
  };

  const previewRows = reportData?.data || [];
  const previewColumns = previewRows.length > 0 ? Object.keys(previewRows[0]) : [];

  return (
    <div className="min-h-screen bg-background flex flex-col lg:flex-row">
      <Sidebar user={currentUser} />

      <div className="flex-1 lg:pl-72 flex flex-col min-w-0">
        <Header
          title="Reporting & Excel Export Engine"
          subtitle="Generate enterprise compliance reports and export styled Microsoft Excel (.XLSX) spreadsheets"
          user={currentUser}
          actions={
            <button
              onClick={handleExportXLSX}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-sans font-medium text-xs rounded-lg shadow-sm transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Download Excel (.XLSX)</span>
            </button>
          }
        />

        {/* Stitch Header Banner */}
        <section className="w-full bg-surface-container-lowest border-b border-outline-variant px-6 lg:px-8 py-6 shadow-subtle">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-col">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-mono text-[11px] uppercase tracking-wider text-primary font-semibold">
                  Analytics Engine // Chain Audit
                </span>
                <span className="text-outline-variant">•</span>
                <span className="font-mono text-[11px] text-on-surface-variant">
                  Styled Workbook Generation
                </span>
              </div>
              <h2 className="font-headline text-2xl lg:text-3xl text-on-surface font-normal tracking-tight">
                Business Telemetry & Compliance Reporting
              </h2>
            </div>

            <button
              onClick={handleExportXLSX}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-sans font-medium text-xs rounded-lg shadow-md transition-all self-start sm:self-auto"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Selected Report (.XLSX)</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-200" />
            </button>
          </div>
        </section>

        <main className="p-6 lg:p-8 max-w-7xl w-full mx-auto flex flex-col gap-6">
          {/* Report Type Selector Cards in Stitch Style */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {reportTypes.map((rt) => {
              const Icon = rt.icon;
              const isSelected = reportType === rt.id;
              return (
                <button
                  key={rt.id}
                  onClick={() => setReportType(rt.id)}
                  className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between hover:-translate-y-0.5 duration-200 ${
                    isSelected
                      ? "bg-primary text-white border-primary shadow-sm"
                      : "bg-surface-container-lowest text-on-surface border-outline-variant/70 hover:border-slate-400 hover:shadow-subtle"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <Icon className={`w-4 h-4 ${isSelected ? "text-blue-300" : "text-primary"}`} />
                    {isSelected && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    )}
                  </div>
                  <div>
                    <h4 className="font-headline font-normal text-sm leading-snug">
                      {rt.label}
                    </h4>
                    <p
                      className={`text-[10px] mt-1 font-sans line-clamp-1 ${
                        isSelected ? "text-slate-300" : "text-on-surface-variant"
                      }`}
                    >
                      {rt.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Filters Bar in Stitch Style */}
          <div className="bg-surface-container-lowest border border-outline-variant p-4 rounded-xl shadow-subtle flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs font-mono font-medium text-on-surface uppercase tracking-wider">
              <Filter className="w-4 h-4 text-primary" />
              <span>Query Parameters:</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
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
                value={salespersonId}
                onChange={(e) => setSalespersonId(e.target.value)}
                className="px-3 py-1.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs font-sans text-on-surface focus:outline-none focus:border-primary shadow-subtle"
              >
                <option value="">All Sales Representatives</option>
                {salespeople.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name}
                  </option>
                ))}
              </select>

              {reportType === "visitors" && (
                <select
                  value={productCategory}
                  onChange={(e) => setProductCategory(e.target.value)}
                  className="px-3 py-1.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs font-sans text-on-surface focus:outline-none focus:border-primary shadow-subtle"
                >
                  <option value="">All Categories</option>
                  {PRODUCT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              )}

              <div className="flex items-center gap-1.5 text-xs text-on-surface-variant font-mono">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="px-2 py-1 bg-surface-container-low border border-outline-crisp rounded text-xs font-mono text-on-surface"
                />
                <span>to</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="px-2 py-1 bg-surface-container-low border border-outline-crisp rounded text-xs font-mono text-on-surface"
                />
              </div>

              {(startDate || endDate || storeId || salespersonId || productCategory) && (
                <button
                  onClick={() => {
                    setStartDate("");
                    setEndDate("");
                    setStoreId("");
                    setSalespersonId("");
                    setProductCategory("");
                  }}
                  className="text-xs text-rose-600 hover:underline font-mono"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Report Data Preview Table in Stitch Style */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-subtle overflow-hidden">
            <div className="px-6 py-4 border-b border-outline-variant flex items-center justify-between">
              <div>
                <h3 className="font-headline font-normal text-lg text-on-surface">
                  Dataset Preview ({previewRows.length} Rows Retrieved)
                </h3>
                <p className="text-xs text-on-surface-variant font-sans">
                  Live data projection ready for formatted Microsoft Excel workbook export
                </p>
              </div>
              <span className="font-mono text-xs text-primary bg-surface-container-low px-2.5 py-1 rounded border border-outline-variant">
                TYPE: {reportType.toUpperCase()}
              </span>
            </div>

            <div className="table-container max-h-[500px] overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-container-low text-secondary font-mono uppercase text-[11px] border-b border-outline-variant sticky top-0">
                  <tr>
                    {previewColumns.map((col) => (
                      <th key={col} className="py-3 px-4 whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={previewColumns.length || 1} className="py-12 text-center text-on-surface-variant font-mono">
                        Querying database records for reporting dataset...
                      </td>
                    </tr>
                  ) : previewRows.length === 0 ? (
                    <tr>
                      <td colSpan={previewColumns.length || 1} className="py-12 text-center text-on-surface-variant font-mono">
                        No records found matching the specified parameters.
                      </td>
                    </tr>
                  ) : (
                    previewRows.map((row: any, i: number) => (
                      <tr key={i} className="hover:bg-surface-container-low/50 transition-colors">
                        {previewColumns.map((col) => (
                          <td key={col} className="py-3 px-4 whitespace-nowrap font-sans text-on-surface">
                            {row[col] !== null && row[col] !== undefined ? String(row[col]) : "—"}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
