"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import {
  Users,
  Layers,
  Clock,
  AlertCircle,
  TrendingUp,
  IndianRupee,
  ShoppingBag,
  ArrowRight,
  Filter,
  BarChart3,
  Calendar,
  Building,
  UserPlus,
  Download,
  Database,
  ArrowUpRight,
  FileSpreadsheet,
} from "lucide-react";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
} from "@/lib/utils";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const CHART_COLORS = [
  "#00193B",
  "#0F2E59",
  "#2563EB",
  "#3B82F6",
  "#60A5FA",
  "#93C5FD",
  "#059669",
  "#D97706",
];

export default function AdminDashboardPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [data, setData] = useState<any>(null);
  const [stores, setStores] = useState<any[]>([]);
  const [salespeople, setSalespeople] = useState<any[]>([]);

  // Filter state
  const [storeFilter, setStoreFilter] = useState("");
  const [salespersonFilter, setSalespersonFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("30"); // 7, 30, all
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (storeFilter) params.append("storeId", storeFilter);
      if (salespersonFilter) params.append("salespersonId", salespersonFilter);

      if (dateFilter === "7") {
        const d = new Date();
        d.setDate(d.getDate() - 7);
        params.append("startDate", d.toISOString().split("T")[0]);
      } else if (dateFilter === "30") {
        const d = new Date();
        d.setDate(d.getDate() - 30);
        params.append("startDate", d.toISOString().split("T")[0]);
      }

      const res = await fetch(`/api/dashboard/admin?${params.toString()}`);
      const dashData = await res.json();
      setData(dashData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Check session
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((authData) => {
        if (!authData?.authenticated || authData?.user?.role !== "ADMIN") {
          router.push("/login");
          return;
        }
        setCurrentUser(authData.user);
      })
      .catch(console.error);

    // Fetch stores & salespeople
    fetch("/api/stores")
      .then((r) => r.json())
      .then((d) => d.stores && setStores(d.stores));

    fetch("/api/salespeople?activeOnly=true")
      .then((r) => r.json())
      .then((d) => d.salespeople && setSalespeople(d.salespeople));
  }, [router]);

  useEffect(() => {
    if (currentUser) {
      fetchDashboardData();
    }
  }, [currentUser, storeFilter, salespersonFilter, dateFilter]);

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center font-mono text-xs text-on-surface-variant animate-pulse">
        Verifying administrator session credentials...
      </div>
    );
  }

  const kpis = data?.kpis || {
    totalVisits: 0,
    uniqueCustomers: 0,
    newVisits: 0,
    activeLeads: 0,
    dueTodayCount: 0,
    overdueCount: 0,
    totalPurchases: 0,
    totalSalesRevenue: 0,
    conversionRate: 0,
  };

  return (
    <div className="min-h-screen bg-background flex flex-col lg:flex-row">
      <Sidebar user={currentUser} />

      <div className="flex-1 lg:pl-72 flex flex-col min-w-0">
        <Header
          title="Executive Command Center"
          subtitle="Retail store visitor metrics, follow-up backlog and sales conversion intelligence"
          user={currentUser}
          actions={
            <Link
              href="/admin/reports"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-surface-container-low hover:bg-surface-container text-on-surface border border-outline-variant font-sans font-medium text-xs rounded-lg transition-colors shadow-subtle"
            >
              <Download className="w-3.5 h-3.5 text-primary" />
              <span>Export Reports</span>
            </Link>
          }
        />

        {/* Top Command & Telemetry Bar from Stitch Design */}
        <section className="w-full bg-surface-container-lowest border-b border-outline-variant px-6 lg:px-8 py-5 shadow-subtle">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-outline font-semibold">
                  Executive Console // Chain Headquarters
                </span>
                <span className="text-outline-variant">•</span>
                <span className="font-mono text-[11px] text-primary font-medium">Session: #HQ-ROOT</span>
              </div>
              <h2 className="font-headline text-2xl lg:text-3xl text-on-surface font-normal tracking-tight">
                Welcome back, {currentUser.name}
              </h2>
              <div className="flex items-center gap-2 text-on-surface-variant font-sans text-xs">
                <Database className="w-3.5 h-3.5 text-surface-tint" />
                <span>Enterprise Database Online (SQLite / Relational Store)</span>
                <span className="text-outline-variant">•</span>
                <span className="inline-flex items-center gap-1.5 text-primary font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Sync Status: Active
                </span>
              </div>
            </div>

            {/* Quick Action Control Group */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-primary hover:bg-primary-container text-white rounded-lg font-sans text-xs font-medium transition-all shadow-sm"
              >
                <UserPlus className="w-4 h-4" />
                <span>Add Walk-In</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-blue-300" />
              </Link>
              <Link
                href="/admin/visitors"
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-surface-container-low text-on-surface hover:bg-surface-container rounded-lg font-sans text-xs font-medium border border-outline-variant transition-all shadow-subtle"
              >
                <Layers className="w-4 h-4 text-primary" />
                <span>Visitor Directory</span>
              </Link>
              <Link
                href="/admin/reports"
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-surface-container-low text-on-surface hover:bg-surface-container rounded-lg font-sans text-xs font-medium border border-outline-variant transition-all shadow-subtle"
              >
                <FileSpreadsheet className="w-4 h-4 text-primary" />
                <span>Reports</span>
              </Link>
            </div>
          </div>
        </section>

        <main className="p-6 lg:p-8 max-w-7xl w-full mx-auto flex flex-col gap-6">
          {/* Telemetry Filters Toolbar */}
          <div className="bg-surface-container-lowest border border-outline-variant p-4 rounded-xl shadow-subtle flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs font-mono font-medium text-on-surface uppercase tracking-wider">
              <Filter className="w-4 h-4 text-primary" />
              <span>Telemetry Filters:</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Store Filter */}
              <select
                value={storeFilter}
                onChange={(e) => setStoreFilter(e.target.value)}
                className="px-3 py-1.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs font-medium text-on-surface focus:outline-none focus:border-primary shadow-subtle"
              >
                <option value="">All Store Locations (3 Branches)</option>
                {stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} Store
                  </option>
                ))}
              </select>

              {/* Salesperson Filter */}
              <select
                value={salespersonFilter}
                onChange={(e) => setSalespersonFilter(e.target.value)}
                className="px-3 py-1.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs font-medium text-on-surface focus:outline-none focus:border-primary shadow-subtle"
              >
                <option value="">All Sales Representatives</option>
                {salespeople.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name}
                  </option>
                ))}
              </select>

              {/* Date Filter Chips */}
              <div className="inline-flex items-center rounded-lg border border-outline-crisp bg-surface-container-low p-1 text-xs">
                {["7", "30", "all"].map((d) => (
                  <button
                    key={d}
                    onClick={() => setDateFilter(d)}
                    className={`px-3 py-1 rounded transition-all font-mono text-[11px] font-medium ${
                      dateFilter === d
                        ? "bg-primary text-white shadow-sm"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    {d === "7" ? "7 Days" : d === "30" ? "30 Days" : "All Time"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* KPI Stat Cards Grid (8 Core Metrics) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Total Footfall"
              value={kpis.totalVisits}
              subtitle="All registered showroom visits"
              icon={Layers}
              badge={`${kpis.newVisits} Today`}
              badgeColor="blue"
            />

            <StatCard
              title="Unique Customers"
              value={kpis.uniqueCustomers}
              subtitle="Distinct profiles in database"
              icon={Users}
              badge={`${kpis.activeLeads} Active Leads`}
              badgeColor="slate"
            />

            <StatCard
              title="Follow-ups Due Today"
              value={kpis.dueTodayCount}
              subtitle="Scheduled calls & visits today"
              icon={Clock}
              badge={kpis.dueTodayCount > 0 ? "ACTION REQUIRED" : "CLEAR"}
              badgeColor={kpis.dueTodayCount > 0 ? "amber" : "emerald"}
            />

            <StatCard
              title="Overdue Follow-ups"
              value={kpis.overdueCount}
              subtitle="Follow-ups past scheduled date"
              icon={AlertCircle}
              badge={kpis.overdueCount > 0 ? "ATTENTION" : "NONE"}
              badgeColor={kpis.overdueCount > 0 ? "rose" : "emerald"}
            />

            <StatCard
              title="Total Purchases"
              value={kpis.totalPurchases}
              subtitle="Converted customer orders"
              icon={ShoppingBag}
              badge="CONFIRMED"
              badgeColor="emerald"
            />

            <StatCard
              title="Recorded Sales Revenue"
              value={formatCurrency(kpis.totalSalesRevenue)}
              subtitle="Gross appliance volume booked"
              icon={IndianRupee}
              trend="Actual invoices booked"
            />

            <StatCard
              title="Sales Conversion Rate"
              value={`${kpis.conversionRate}%`}
              subtitle="Unique customer conversion ratio"
              icon={TrendingUp}
              progressPercent={kpis.conversionRate}
            />

            <StatCard
              title="Store Network Node"
              value="3 Branches"
              subtitle="Whitefield • Battarahalli • Basavanagudi"
              icon={Building}
              trend="100% Operational"
            />
          </div>

          {/* Interactive Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Daily Visitor Registrations Area Chart (8 cols) */}
            <div className="lg:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-subtle p-6 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-headline font-normal text-xl text-on-surface">
                    Visitor Footfall Trend
                  </h3>
                  <p className="text-xs text-on-surface-variant font-sans mt-0.5">
                    Daily showroom walk-ins registered over the rolling 14-day window
                  </p>
                </div>
                <span className="text-[11px] font-mono text-on-surface-variant bg-surface-container-low px-2.5 py-1 rounded border border-outline-variant">
                  ROLLING 14 DAYS
                </span>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={data?.charts?.dailyVisitsTrend || []}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="visitorGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00193B" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#00193B" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="date"
                      stroke="#747780"
                      fontSize={11}
                      tickLine={false}
                    />
                    <YAxis
                      stroke="#747780"
                      fontSize={11}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        border: "1px solid #CBD5E1",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="visitors"
                      stroke="#00193B"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#visitorGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Store Breakdown Bar Chart (4 cols) */}
            <div className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-subtle p-6 flex flex-col justify-between">
              <div className="mb-4">
                <h3 className="font-headline font-normal text-xl text-on-surface">
                  Branch Traffic Share
                </h3>
                <p className="text-xs text-on-surface-variant font-sans mt-0.5">
                  Visitor registrations per store branch
                </p>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data?.charts?.storeBreakdown || []}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <XAxis
                      dataKey="name"
                      stroke="#747780"
                      fontSize={11}
                      tickLine={false}
                    />
                    <YAxis
                      stroke="#747780"
                      fontSize={11}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        border: "1px solid #CBD5E1",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="visits" fill="#0F2E59" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Second Row Charts: Product Category & Customer Funnel */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Product Category Breakdown */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-subtle p-6">
              <h3 className="font-headline font-normal text-xl text-on-surface mb-0.5">
                Product Category Demand
              </h3>
              <p className="text-xs text-on-surface-variant mb-4">
                Customer preference breakdown across home appliance lines
              </p>

              <div className="h-56 w-full flex items-center justify-center">
                {data?.charts?.categoryBreakdown?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.charts.categoryBreakdown}
                        dataKey="count"
                        nameKey="category"
                        cx="50%"
                        cy="50%"
                        outerRadius={75}
                        label={({ category, count }) => `${category} (${count})`}
                        labelLine={false}
                        fontSize={11}
                      >
                        {data.charts.categoryBreakdown.map((_: any, index: number) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={CHART_COLORS[index % CHART_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-xs text-slate-400 font-mono">No category data yet</div>
                )}
              </div>
            </div>

            {/* Customer Status Distribution */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-subtle p-6">
              <h3 className="font-headline font-normal text-xl text-on-surface mb-0.5">
                Lead Pipeline Funnel
              </h3>
              <p className="text-xs text-on-surface-variant mb-4">
                Status progression across all registered showroom leads
              </p>

              <div className="space-y-3 mt-2">
                {data?.charts?.statusBreakdown?.map((st: any) => (
                  <div key={st.status} className="flex flex-col gap-1 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-on-surface">{st.status}</span>
                      <span className="font-mono text-on-surface-variant text-[11px]">{st.count} leads</span>
                    </div>
                    <div className="w-full bg-surface-container-low h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-primary h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round((st.count / (kpis.uniqueCustomers || 1)) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Tables Row: Recent Visitors & Urgent Follow-ups */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Recent Visitors Table (7 cols) */}
            <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-subtle overflow-hidden">
              <div className="px-6 py-4 border-b border-outline-variant flex items-center justify-between">
                <div>
                  <h3 className="font-headline font-normal text-lg text-on-surface">
                    Recent Showroom Visitors
                  </h3>
                  <p className="text-xs text-on-surface-variant font-sans">
                    Latest registered walk-in customers
                  </p>
                </div>
                <Link
                  href="/admin/visitors"
                  className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="table-container">
                <table className="w-full text-left text-xs">
                  <thead className="bg-surface-container-low text-secondary font-mono uppercase text-[11px] border-b border-outline-variant">
                    <tr>
                      <th className="py-3 px-4">Visitor ID</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Store</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data?.tables?.recentVisitors?.map((v: any) => (
                      <tr key={v.id} className="hover:bg-surface-container-low/50 transition-colors">
                        <td className="py-3 px-4 font-mono font-medium text-primary">
                          <Link href={`/customers/${v.customer.id}`} className="hover:underline">
                            {v.visitorId}
                          </Link>
                        </td>
                        <td className="py-3 px-4">
                          <Link
                            href={`/customers/${v.customer.id}`}
                            className="font-medium text-on-surface hover:text-primary block"
                          >
                            {v.customer.name}
                          </Link>
                          <span className="text-[11px] font-mono text-on-surface-variant">
                            {v.customer.phone}
                          </span>
                        </td>
                        <td className="py-3 px-4">{v.store?.name}</td>
                        <td className="py-3 px-4 font-medium">{v.productCategory}</td>
                        <td className="py-3 px-4">
                          <StatusBadge status={v.customer.currentStatus} size="sm" />
                        </td>
                        <td className="py-3 px-4 font-mono text-on-surface-variant">
                          {formatDate(v.visitDate)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Urgent Follow-ups Table (5 cols) */}
            <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-subtle overflow-hidden">
              <div className="px-6 py-4 border-b border-outline-variant flex items-center justify-between">
                <div>
                  <h3 className="font-headline font-normal text-lg text-on-surface">
                    Urgent Follow-ups Backlog
                  </h3>
                  <p className="text-xs text-on-surface-variant font-sans">
                    Due today or overdue interactions
                  </p>
                </div>
                <Link
                  href="/admin/followups"
                  className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium"
                >
                  <span>View Backlog</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="p-4 space-y-3">
                {data?.tables?.urgentFollowUps?.length === 0 ? (
                  <div className="py-8 text-center text-xs text-on-surface-variant font-mono">
                    All follow-up queues are currently clear.
                  </div>
                ) : (
                  data?.tables?.urgentFollowUps?.map((f: any) => (
                    <div
                      key={f.id}
                      className="p-3.5 rounded-lg border border-outline-variant bg-surface-container-low flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <Link
                          href={`/customers/${f.customer.id}`}
                          className="font-medium text-xs text-on-surface hover:text-primary"
                        >
                          {f.customer.name}
                        </Link>
                        <span className="text-[11px] font-mono text-rose-700 font-semibold">
                          Due: {formatDate(f.nextFollowUpDate)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-on-surface-variant font-mono">
                        <span>Rep: {f.salesperson?.name}</span>
                        <span>{f.visit?.productCategory || "Consultation"}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Salesperson Performance Leaderboard Table */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-subtle overflow-hidden">
            <div className="px-6 py-4 border-b border-outline-variant flex items-center justify-between">
              <div>
                <h3 className="font-headline font-normal text-lg text-on-surface">
                  Salesperson Performance Leaderboard
                </h3>
                <p className="text-xs text-on-surface-variant font-sans">
                  Conversion metrics, visitor allocations, and revenue per sales representative
                </p>
              </div>
              <Link
                href="/admin/salespeople"
                className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium"
              >
                <span>Manage Staff</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="table-container">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface-container-low text-secondary font-mono uppercase text-[11px] border-b border-outline-variant">
                  <tr>
                    <th className="py-3 px-4">Salesperson</th>
                    <th className="py-3 px-4">Store</th>
                    <th className="py-3 px-4">Assigned Visitors</th>
                    <th className="py-3 px-4">Follow-ups Logged</th>
                    <th className="py-3 px-4">Sales Count</th>
                    <th className="py-3 px-4">Gross Revenue</th>
                    <th className="py-3 px-4">Conversion Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data?.tables?.salespersonPerformance?.map((sp: any) => (
                    <tr key={sp.id} className="hover:bg-surface-container-low/50 transition-colors">
                      <td className="py-3 px-4">
                        <span className="font-medium text-on-surface block">{sp.name}</span>
                        <span className="text-[11px] font-mono text-on-surface-variant">@{sp.username}</span>
                      </td>
                      <td className="py-3 px-4">{sp.store}</td>
                      <td className="py-3 px-4 font-mono">{sp.assignedVisitors}</td>
                      <td className="py-3 px-4 font-mono">{sp.followUpsLogged}</td>
                      <td className="py-3 px-4 font-mono font-medium">{sp.salesCount}</td>
                      <td className="py-3 px-4 font-mono font-bold text-emerald-700">
                        {formatCurrency(sp.revenue)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-mono font-semibold text-primary">
                          {sp.conversionRate}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
