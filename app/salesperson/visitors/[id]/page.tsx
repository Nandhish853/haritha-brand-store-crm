"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import {
  ArrowLeft,
  ShoppingBag,
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  AlertCircle,
  IndianRupee,
  FileText,
  PhoneCall,
  Clock,
  User,
  Phone,
  Mail,
  MapPin,
  Building,
  CheckSquare,
  Sparkles,
  FileSpreadsheet,
  Calendar,
  Layers,
} from "lucide-react";
import { PRODUCT_CATEGORIES, FOLLOW_UP_STATUSES, formatCurrency } from "@/lib/utils";

const BUDGET_RANGES = [
  "Select Suggested Range",
  "Under ₹50,000",
  "₹50,000 - ₹1,00,000",
  "₹1,00,000 - ₹2,50,000",
  "₹2,50,000 - ₹5,00,000",
  "₹5,00,000 - ₹10,00,000",
  "₹10,00,000+",
  "Custom Budget",
];

const SALES_PROGRESS_STATUSES = [
  "New",
  "Contacted",
  "Consultation Scheduled",
  "Quotation Shared",
  "Negotiation",
  "Converted",
  "Lost",
  "On Hold",
];

interface ProductRow {
  slNo: number;
  productCategory: string;
  customProduct: string;
  modelRequirement: string;
  pdiCallNo: string;
  installationCallNo: string;
  demoCallNo: string;
}

interface AdditionalFollowUp {
  date: string;
  discussion: string;
  status: string;
}

export default function SalespersonVisitorDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const router = useRouter();
  const visitId = params.id;

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [visit, setVisit] = useState<any>(null);

  // Products
  const [products, setProducts] = useState<ProductRow[]>([
    {
      slNo: 1,
      productCategory: PRODUCT_CATEGORIES[0],
      customProduct: "",
      modelRequirement: "",
      pdiCallNo: "",
      installationCallNo: "",
      demoCallNo: "",
    },
  ]);

  // Budget
  const [budgetRange, setBudgetRange] = useState(BUDGET_RANGES[0]);
  const [budget, setBudget] = useState("");
  const [budgetNotes, setBudgetNotes] = useState("");

  // Quotation & Estimates
  const [estimatedValue, setEstimatedValue] = useState("");
  const [quotationShared, setQuotationShared] = useState(false);
  const [quotationNumber, setQuotationNumber] = useState("");
  const [quotationDate, setQuotationDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [quotationAmount, setQuotationAmount] = useState("");
  const [quotationNotes, setQuotationNotes] = useState("");

  // Follow-ups
  const [followUp1Date, setFollowUp1Date] = useState("");
  const [followUp1Outcome, setFollowUp1Outcome] = useState("");
  const [followUp2Date, setFollowUp2Date] = useState("");
  const [followUp2Outcome, setFollowUp2Outcome] = useState("");
  const [additionalFollowUps, setAdditionalFollowUps] = useState<AdditionalFollowUp[]>([]);
  const [nextFollowUpDate, setNextFollowUpDate] = useState("");
  const [followUpStatus, setFollowUpStatus] = useState("Pending");
  const [remarks, setRemarks] = useState("");

  // Sales Status
  const [currentStatus, setCurrentStatus] = useState("New");
  const [lostReason, setLostReason] = useState("");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((authData) => {
        if (!authData?.authenticated) {
          router.push("/salesperson/login");
          return;
        }
        setCurrentUser(authData.user);
        loadVisitData();
      })
      .catch(() => router.push("/salesperson/login"));
  }, [router, visitId]);

  const loadVisitData = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await fetch(`/api/visitors/${visitId}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to load visitor record.");
      }

      const v = data.visit;
      setVisit(v);

      if (v.products && v.products.length > 0) {
        setProducts(
          v.products.map((p: any, idx: number) => ({
            slNo: idx + 1,
            productCategory: p.productCategory || PRODUCT_CATEGORIES[0],
            customProduct: p.customProduct || "",
            modelRequirement: p.modelRequirement || "",
            pdiCallNo: p.pdiCallNo || "",
            installationCallNo: p.installationCallNo || "",
            demoCallNo: p.demoCallNo || "",
          }))
        );
      } else {
        setProducts([
          {
            slNo: 1,
            productCategory: v.productCategory || PRODUCT_CATEGORIES[0],
            customProduct: "",
            modelRequirement: v.requirements || "",
            pdiCallNo: "",
            installationCallNo: "",
            demoCallNo: "",
          },
        ]);
      }

      setBudgetRange(v.budgetRange || BUDGET_RANGES[0]);
      setBudget(v.budget || "");
      setBudgetNotes(v.budgetNotes || "");

      setEstimatedValue(v.estimatedValue ? String(v.estimatedValue) : "");
      setQuotationShared(Boolean(v.quotationShared));
      setQuotationNumber(v.quotationNumber || "");
      if (v.quotationDate) {
        setQuotationDate(new Date(v.quotationDate).toISOString().split("T")[0]);
      }
      setQuotationAmount(v.quotationAmount ? String(v.quotationAmount) : "");
      setQuotationNotes(v.quotationNotes || "");

      if (v.followUp1Date) {
        setFollowUp1Date(new Date(v.followUp1Date).toISOString().split("T")[0]);
      }
      setFollowUp1Outcome(v.followUp1Outcome || "");

      if (v.followUp2Date) {
        setFollowUp2Date(new Date(v.followUp2Date).toISOString().split("T")[0]);
      }
      setFollowUp2Outcome(v.followUp2Outcome || "");

      if (v.nextFollowUpDate) {
        setNextFollowUpDate(new Date(v.nextFollowUpDate).toISOString().split("T")[0]);
      }
      setFollowUpStatus(v.followUpStatus || "Pending");
      setRemarks(v.remarks || "");

      setCurrentStatus(v.customer?.currentStatus || "New");
      setLostReason(v.customer?.lostReason || "");

      // If additional follow-ups exist beyond the first 2
      if (v.followUps && v.followUps.length > 2) {
        const extra = v.followUps.slice(2).map((f: any) => ({
          date: f.nextFollowUpDate ? new Date(f.nextFollowUpDate).toISOString().split("T")[0] : "",
          discussion: f.outcome || f.notes || "",
          status: f.statusAtFollowUp || "In Progress",
        }));
        setAdditionalFollowUps(extra);
      }
    } catch (err: any) {
      setError(err.message || "Failed to load visitor details.");
    } finally {
      setLoading(false);
    }
  };

  const handleProductChange = (index: number, field: keyof ProductRow, val: any) => {
    const updated = [...products];
    (updated[index] as any)[field] = val;
    setProducts(updated);
  };

  const addProductRow = () => {
    setProducts((prev) => [
      ...prev,
      {
        slNo: prev.length + 1,
        productCategory: PRODUCT_CATEGORIES[0],
        customProduct: "",
        modelRequirement: "",
        pdiCallNo: "",
        installationCallNo: "",
        demoCallNo: "",
      },
    ]);
  };

  const removeProductRow = (index: number) => {
    if (products.length <= 1) return;
    const filtered = products
      .filter((_, idx) => idx !== index)
      .map((p, idx) => ({ ...p, slNo: idx + 1 }));
    setProducts(filtered);
  };

  const addAdditionalFollowUp = () => {
    setAdditionalFollowUps((prev) => [
      ...prev,
      {
        date: new Date(Date.now() + 14 * 86400000).toISOString().split("T")[0],
        discussion: "",
        status: "Pending",
      },
    ]);
  };

  const removeAdditionalFollowUp = (index: number) => {
    setAdditionalFollowUps((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleAdditionalFollowUpChange = (index: number, field: keyof AdditionalFollowUp, val: string) => {
    const updated = [...additionalFollowUps];
    updated[index][field] = val;
    setAdditionalFollowUps(updated);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");
    setSaving(true);

    try {
      const payload = {
        products,
        budgetRange,
        budget: budget.trim() || null,
        budgetNotes: budgetNotes.trim() || null,
        estimatedValue: estimatedValue ? parseFloat(estimatedValue) : null,
        quotationShared,
        quotationNumber: quotationShared ? quotationNumber.trim() || null : null,
        quotationDate: quotationShared && quotationDate ? quotationDate : null,
        quotationAmount: quotationShared && quotationAmount ? parseFloat(quotationAmount) : null,
        quotationNotes: quotationShared ? quotationNotes.trim() || null : null,
        followUp1Date: followUp1Date || null,
        followUp1Outcome: followUp1Outcome.trim() || null,
        followUp2Date: followUp2Date || null,
        followUp2Outcome: followUp2Outcome.trim() || null,
        nextFollowUpDate: nextFollowUpDate || null,
        followUpStatus,
        remarks: remarks.trim() || null,
        currentStatus,
        lostReason: currentStatus === "Lost" ? lostReason.trim() : null,
      };

      const res = await fetch(`/api/visitors/${visitId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save Stage 2 details.");
      }

      setSuccessMessage("Product Requirements & Sales Follow-up details successfully saved!");
      loadVisitData();
    } catch (err: any) {
      setError(err.message || "Failed to update record.");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !currentUser) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center font-mono text-xs text-slate-500 animate-pulse">
        Loading visitor Stage 2 workspace...
      </div>
    );
  }

  if (error || !visit) {
    return (
      <div className="min-h-screen bg-surface flex flex-col lg:flex-row">
        <Sidebar user={currentUser} />
        <div className="flex-1 lg:pl-72 flex flex-col min-w-0">
          <Header title="Access Restricted" user={currentUser} />
          <div className="p-8 max-w-xl mx-auto w-full flex flex-col items-center justify-center my-auto">
            <div className="bg-white border border-rose-200 p-8 rounded-2xl shadow-subtle text-center w-full">
              <AlertCircle className="w-12 h-12 text-rose-600 mx-auto mb-3" />
              <h2 className="font-headline font-semibold text-xl text-on-surface mb-2">
                Access Denied
              </h2>
              <p className="text-xs text-on-surface-variant font-sans mb-6">
                {error || "You do not have permission to access this visitor record. Sales representatives can only view and update records assigned to them."}
              </p>
              <Link
                href="/salesperson/visitors"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-xs font-medium hover:bg-primary-container transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Return to My Assigned Visitors</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const assignedRepName =
    visit?.assignedSalesperson?.name || currentUser?.name || "Assigned Consultant";
  const storeBranchName = visit?.store?.name || currentUser?.storeName || "Showroom Terminal";

  return (
    <div className="min-h-screen bg-background flex flex-col lg:flex-row">
      <Sidebar user={currentUser} />

      <div className="flex-1 lg:pl-72 flex flex-col min-w-0">
        <Header
          title={`Visitor Details: ${visit?.customer?.name || "Customer"}`}
          subtitle={`Reference ID: ${visit?.visitorId} • Branch: ${storeBranchName}`}
          user={currentUser}
          actions={
            <Link
              href="/salesperson/visitors"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-surface hover:bg-slate-100 text-slate-700 border border-outline-variant font-medium text-xs rounded-lg transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Visitors</span>
            </Link>
          }
        />

        <main className="p-6 lg:p-8 max-w-6xl w-full mx-auto flex flex-col gap-6">
          {error && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="font-sans">{error}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span className="font-sans font-medium">{successMessage}</span>
            </div>
          )}

          {/* Section 1: Read-Only Customer Intake Profile (Stage 1) */}
          <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-subtle p-6 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-outline-variant gap-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-slate-100 text-slate-700 font-mono text-xs flex items-center justify-center font-bold">
                  1
                </span>
                <h3 className="font-headline font-semibold text-lg text-on-surface">
                  Customer Intake Details (Stage 1 Submission)
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs px-2.5 py-1 bg-surface-container rounded-full text-slate-700 font-semibold border border-outline-variant">
                  {visit?.visitorId}
                </span>
                <span
                  className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full ${
                    visit?.stage === "STAGE_2"
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-amber-50 text-amber-700 border border-amber-200"
                  }`}
                >
                  {visit?.stage === "STAGE_2" ? "Stage 2 Completed" : "Stage 1 Awaiting Completion"}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-slate-400 font-mono text-[10px] block uppercase">Customer Name</span>
                <span className="font-semibold text-on-surface text-sm">{visit?.customer?.name}</span>
              </div>
              <div>
                <span className="text-slate-400 font-mono text-[10px] block uppercase">Mobile Number</span>
                <span className="font-mono text-on-surface font-medium">{visit?.customer?.phone}</span>
              </div>
              <div>
                <span className="text-slate-400 font-mono text-[10px] block uppercase">Alternate Number</span>
                <span className="font-mono text-slate-700">{visit?.customer?.alternatePhone || "—"}</span>
              </div>
              <div>
                <span className="text-slate-400 font-mono text-[10px] block uppercase">Email ID</span>
                <span className="text-slate-700">{visit?.customer?.email || "—"}</span>
              </div>
              <div>
                <span className="text-slate-400 font-mono text-[10px] block uppercase">Purchase Timeline</span>
                <span className="text-on-surface font-medium">{visit?.purchaseTimeline || "—"}</span>
              </div>
              <div>
                <span className="text-slate-400 font-mono text-[10px] block uppercase">Preferred Contact</span>
                <span className="text-on-surface font-medium">{visit?.customer?.preferredContact || "Call"}</span>
              </div>
              <div>
                <span className="text-slate-400 font-mono text-[10px] block uppercase">Architect / Interior</span>
                <span className="text-slate-800">{visit?.customer?.architect || "—"}</span>
              </div>
              <div>
                <span className="text-slate-400 font-mono text-[10px] block uppercase">Kitchen Vendor</span>
                <span className="text-slate-800">{visit?.customer?.kitchenVendor || "—"}</span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-400 font-mono text-[10px] block uppercase">Builder / Project</span>
                <span className="text-slate-800">{visit?.customer?.builderProject || "—"}</span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-400 font-mono text-[10px] block uppercase">Site Address</span>
                <span className="text-slate-800">{visit?.customer?.siteAddress || "—"}</span>
              </div>
            </div>
          </section>

          {/* Section 2: Product Requirements & Sales Follow-up (Salesperson-Only Form) */}
          <form onSubmit={handleSave} className="flex flex-col gap-6">
            <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-elevated p-6 sm:p-8 space-y-6">
              {/* Section Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-outline-variant gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center shadow-sm">
                    <ShoppingBag className="w-5 h-5 text-blue-200" />
                  </div>
                  <div>
                    <h2 className="font-headline font-semibold text-xl text-on-surface tracking-tight">
                      Product Requirements & Sales Follow-up
                    </h2>
                    <p className="text-xs text-on-surface-variant font-sans mt-0.5">
                      Stage 2 internal sales consultation, appliance models, call reference numbers, and follow-up pipeline.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto bg-surface-container-low px-3 py-1.5 rounded-lg border border-outline-variant text-xs">
                  <User className="w-3.5 h-3.5 text-primary" />
                  <span className="text-slate-500 font-mono text-[11px]">Salesperson:</span>
                  <span className="font-semibold text-on-surface">{assignedRepName}</span>
                </div>
              </div>

              {/* 2A: Multiple Product Requirements Table (Stitch UI Table) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-headline font-semibold text-base text-on-surface flex items-center gap-2">
                      <Layers className="w-4 h-4 text-primary" />
                      <span>Multiple Product Requirements</span>
                    </h3>
                    <p className="text-xs text-on-surface-variant font-sans">
                      Add multiple appliance categories, model numbers, and independent call identifiers.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={addProductRow}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-primary hover:bg-primary-container text-white font-medium text-xs rounded-lg shadow-sm transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Another Product</span>
                  </button>
                </div>

                <div className="table-container overflow-x-auto border border-outline-variant rounded-xl">
                  <table className="w-full text-left text-xs min-w-[850px]">
                    <thead className="bg-surface-container-low text-on-surface font-mono uppercase text-[11px] border-b border-outline-variant">
                      <tr>
                        <th className="py-3 px-3 w-14 text-center">Sl. No.</th>
                        <th className="py-3 px-3 w-48">Product Category *</th>
                        <th className="py-3 px-3 min-w-[240px]">Model / Requirement *</th>
                        <th className="py-3 px-3 w-36">PDI Call No.</th>
                        <th className="py-3 px-3 w-36">Installation Call No.</th>
                        <th className="py-3 px-3 w-36">Demo Call No.</th>
                        <th className="py-3 px-3 w-16 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/60 bg-surface-container-lowest">
                      {products.map((row, index) => {
                        const isOther = row.productCategory === "Other";
                        return (
                          <tr key={index} className="hover:bg-surface-container-low/50 transition-colors">
                            {/* Sl. No. */}
                            <td className="py-2.5 px-3 text-center font-mono font-semibold text-slate-600 bg-surface-container-low/30">
                              {row.slNo}
                            </td>

                            {/* Product Category Dropdown */}
                            <td className="py-2.5 px-3">
                              <select
                                value={row.productCategory}
                                onChange={(e) =>
                                  handleProductChange(index, "productCategory", e.target.value)
                                }
                                className="w-full px-2.5 py-1.5 bg-white border border-outline-crisp rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:border-primary shadow-subtle cursor-pointer"
                              >
                                {PRODUCT_CATEGORIES.map((cat) => (
                                  <option key={cat} value={cat}>
                                    {cat}
                                  </option>
                                ))}
                              </select>
                              {isOther && (
                                <input
                                  type="text"
                                  value={row.customProduct}
                                  onChange={(e) =>
                                    handleProductChange(index, "customProduct", e.target.value)
                                  }
                                  placeholder="Specify custom appliance..."
                                  className="w-full mt-1.5 px-2 py-1 bg-white border border-blue-300 rounded text-xs text-slate-800 focus:outline-none font-sans"
                                />
                              )}
                            </td>

                            {/* Model / Requirement */}
                            <td className="py-2.5 px-3">
                              <input
                                type="text"
                                value={row.modelRequirement}
                                onChange={(e) =>
                                  handleProductChange(index, "modelRequirement", e.target.value)
                                }
                                placeholder="e.g. Bosch Serie 6 French Door 559L (KGN56HI30I)"
                                className="w-full px-2.5 py-1.5 bg-white border border-outline-crisp rounded-lg text-xs text-slate-800 focus:outline-none focus:border-primary shadow-subtle font-sans"
                              />
                            </td>

                            {/* PDI Call No. */}
                            <td className="py-2.5 px-3">
                              <input
                                type="text"
                                value={row.pdiCallNo}
                                onChange={(e) =>
                                  handleProductChange(index, "pdiCallNo", e.target.value)
                                }
                                placeholder="PDI-8801"
                                className="w-full px-2.5 py-1.5 bg-white border border-outline-crisp rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:border-primary shadow-subtle"
                              />
                            </td>

                            {/* Installation Call No. */}
                            <td className="py-2.5 px-3">
                              <input
                                type="text"
                                value={row.installationCallNo}
                                onChange={(e) =>
                                  handleProductChange(index, "installationCallNo", e.target.value)
                                }
                                placeholder="INS-9901"
                                className="w-full px-2.5 py-1.5 bg-white border border-outline-crisp rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:border-primary shadow-subtle"
                              />
                            </td>

                            {/* Demo Call No. */}
                            <td className="py-2.5 px-3">
                              <input
                                type="text"
                                value={row.demoCallNo}
                                onChange={(e) =>
                                  handleProductChange(index, "demoCallNo", e.target.value)
                                }
                                placeholder="DEM-7701"
                                className="w-full px-2.5 py-1.5 bg-white border border-outline-crisp rounded-lg text-xs font-mono text-slate-800 focus:outline-none focus:border-primary shadow-subtle"
                              />
                            </td>

                            {/* Delete Action */}
                            <td className="py-2.5 px-3 text-center">
                              {products.length > 1 ? (
                                <button
                                  type="button"
                                  onClick={() => removeProductRow(index)}
                                  className="text-slate-400 hover:text-rose-600 transition-colors p-1 rounded"
                                  title="Delete product row"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              ) : (
                                <span className="text-slate-300 text-xs">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 2B: Budget Requirements & Valuation */}
              <div className="pt-4 border-t border-outline-variant space-y-3">
                <div className="flex items-center gap-2">
                  <IndianRupee className="w-4 h-4 text-primary" />
                  <h3 className="font-headline font-semibold text-base text-on-surface">
                    Budget & Deal Estimates
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-on-surface">
                      Suggested Budget Range Dropdown
                    </label>
                    <select
                      value={budgetRange}
                      onChange={(e) => setBudgetRange(e.target.value)}
                      className="px-3.5 py-2.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs text-on-surface focus:outline-none focus:border-primary cursor-pointer"
                    >
                      {BUDGET_RANGES.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-on-surface">
                      Manual Budget Entry (Custom)
                    </label>
                    <input
                      type="text"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      placeholder="e.g. ₹2,50,000 - ₹3,00,000"
                      className="px-3.5 py-2.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs font-mono text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-on-surface">
                      Estimated Deal Value (₹ INR)
                    </label>
                    <input
                      type="number"
                      value={estimatedValue}
                      onChange={(e) => setEstimatedValue(e.target.value)}
                      placeholder="e.g. 285000"
                      className="px-3.5 py-2.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs font-mono text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="sm:col-span-3 flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-on-surface">
                      Budget Notes & Flexibility
                    </label>
                    <input
                      type="text"
                      value={budgetNotes}
                      onChange={(e) => setBudgetNotes(e.target.value)}
                      placeholder="e.g. Customer is open to higher package if inclusive of 5-year warranty"
                      className="px-3.5 py-2.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs text-on-surface focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>
              </div>

              {/* 2C: Quotation Details */}
              <div className="pt-4 border-t border-outline-variant space-y-3">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-primary" />
                  <h3 className="font-headline font-semibold text-base text-on-surface">
                    Quotation Management
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-on-surface">
                      Quotation Shared? (Yes / No)
                    </label>
                    <select
                      value={quotationShared ? "Yes" : "No"}
                      onChange={(e) => setQuotationShared(e.target.value === "Yes")}
                      className="px-3.5 py-2.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs font-semibold text-on-surface focus:outline-none focus:border-primary cursor-pointer"
                    >
                      <option value="No">No</option>
                      <option value="Yes">Yes</option>
                    </select>
                  </div>

                  {quotationShared && (
                    <>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-medium text-on-surface">
                          Quotation Number
                        </label>
                        <input
                          type="text"
                          value={quotationNumber}
                          onChange={(e) => setQuotationNumber(e.target.value)}
                          placeholder="QT-2026-001"
                          className="px-3.5 py-2.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs font-mono text-on-surface focus:outline-none focus:border-primary"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-medium text-on-surface">
                          Quotation Amount (₹ INR)
                        </label>
                        <input
                          type="number"
                          value={quotationAmount}
                          onChange={(e) => setQuotationAmount(e.target.value)}
                          placeholder="275000"
                          className="px-3.5 py-2.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs font-mono text-on-surface focus:outline-none focus:border-primary"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-medium text-on-surface">
                          Quotation Date
                        </label>
                        <input
                          type="date"
                          value={quotationDate}
                          onChange={(e) => setQuotationDate(e.target.value)}
                          className="px-3.5 py-2.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs text-on-surface focus:outline-none focus:border-primary cursor-pointer"
                        />
                      </div>

                      <div className="sm:col-span-2 flex flex-col gap-1.5">
                        <label className="text-xs font-medium text-on-surface">
                          Quotation Notes & Discounts
                        </label>
                        <input
                          type="text"
                          value={quotationNotes}
                          onChange={(e) => setQuotationNotes(e.target.value)}
                          placeholder="Inclusive of 5% festive discount and complimentary delivery"
                          className="px-3.5 py-2.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs text-on-surface focus:outline-none focus:border-primary"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* 2D: Follow-up Requirements */}
              <div className="pt-4 border-t border-outline-variant space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <PhoneCall className="w-4 h-4 text-primary" />
                    <h3 className="font-headline font-semibold text-base text-on-surface">
                      Follow-up Pipeline & Customer Interactions
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={addAdditionalFollowUp}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-surface-container hover:bg-surface-bright text-primary border border-outline-variant rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Follow-up Record</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Follow-up 1 */}
                  <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant flex flex-col gap-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-primary font-mono uppercase tracking-wider">
                        Follow-up 1 Date & Discussion
                      </span>
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                    <input
                      type="date"
                      value={followUp1Date}
                      onChange={(e) => setFollowUp1Date(e.target.value)}
                      className="px-3 py-2 bg-white border border-outline-crisp rounded-lg text-xs cursor-pointer"
                    />
                    <textarea
                      rows={2}
                      value={followUp1Outcome}
                      onChange={(e) => setFollowUp1Outcome(e.target.value)}
                      placeholder="Follow-up 1 discussion outcome, customer requirements, next steps..."
                      className="px-3 py-2 bg-white border border-outline-crisp rounded-lg text-xs leading-relaxed"
                    />
                  </div>

                  {/* Follow-up 2 */}
                  <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant flex flex-col gap-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-primary font-mono uppercase tracking-wider">
                        Follow-up 2 Date & Discussion
                      </span>
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                    <input
                      type="date"
                      value={followUp2Date}
                      onChange={(e) => setFollowUp2Date(e.target.value)}
                      className="px-3 py-2 bg-white border border-outline-crisp rounded-lg text-xs cursor-pointer"
                    />
                    <textarea
                      rows={2}
                      value={followUp2Outcome}
                      onChange={(e) => setFollowUp2Outcome(e.target.value)}
                      placeholder="Follow-up 2 discussion outcome, site readiness, builder coordination..."
                      className="px-3 py-2 bg-white border border-outline-crisp rounded-lg text-xs leading-relaxed"
                    />
                  </div>
                </div>

                {/* Additional follow-up records */}
                {additionalFollowUps.map((extra, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl bg-surface-container-low/70 border border-outline-variant flex flex-col gap-2.5 relative"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-secondary font-mono uppercase tracking-wider">
                        Additional Follow-up #{idx + 3}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeAdditionalFollowUp(idx)}
                        className="text-slate-400 hover:text-rose-600 text-xs font-mono flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="date"
                        value={extra.date}
                        onChange={(e) =>
                          handleAdditionalFollowUpChange(idx, "date", e.target.value)
                        }
                        className="px-3 py-2 bg-white border border-outline-crisp rounded-lg text-xs cursor-pointer"
                      />
                      <input
                        type="text"
                        value={extra.status}
                        onChange={(e) =>
                          handleAdditionalFollowUpChange(idx, "status", e.target.value)
                        }
                        placeholder="Status (e.g. Scheduled, Negotiation)"
                        className="px-3 py-2 bg-white border border-outline-crisp rounded-lg text-xs"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={extra.discussion}
                      onChange={(e) =>
                        handleAdditionalFollowUpChange(idx, "discussion", e.target.value)
                      }
                      placeholder="Interaction summary and next actions..."
                      className="px-3 py-2 bg-white border border-outline-crisp rounded-lg text-xs leading-relaxed"
                    />
                  </div>
                ))}

                {/* Next Follow-up Date, Follow-up Status, Sales Status */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-on-surface">
                      Next Follow-up Scheduled Date
                    </label>
                    <input
                      type="date"
                      value={nextFollowUpDate}
                      onChange={(e) => setNextFollowUpDate(e.target.value)}
                      className="px-3.5 py-2.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs text-on-surface focus:outline-none focus:border-primary cursor-pointer"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-on-surface">
                      Follow-up Queue Status
                    </label>
                    <select
                      value={followUpStatus}
                      onChange={(e) => setFollowUpStatus(e.target.value)}
                      className="px-3.5 py-2.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs text-on-surface focus:outline-none focus:border-primary cursor-pointer"
                    >
                      {FOLLOW_UP_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-on-surface font-semibold">
                      Current Sales Status *
                    </label>
                    <select
                      value={currentStatus}
                      onChange={(e) => setCurrentStatus(e.target.value)}
                      className="px-3.5 py-2.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs font-semibold text-on-surface focus:outline-none focus:border-primary cursor-pointer"
                    >
                      {SALES_PROGRESS_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  {currentStatus === "Lost" && (
                    <div className="sm:col-span-3 flex flex-col gap-1.5">
                      <label className="text-xs font-medium text-rose-700">
                        Reason for Lost Opportunity *
                      </label>
                      <input
                        type="text"
                        value={lostReason}
                        onChange={(e) => setLostReason(e.target.value)}
                        placeholder="e.g. Budget mismatch / Purchased from competitor / Project delayed"
                        className="px-3.5 py-2.5 bg-rose-50 border border-rose-300 text-rose-900 rounded-lg text-xs focus:outline-none"
                      />
                    </div>
                  )}

                  <div className="sm:col-span-3 flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-on-surface">
                      Salesperson Remarks
                    </label>
                    <textarea
                      rows={2}
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="Special client instructions, modular kitchen brand compatibility, delivery preferences..."
                      className="px-3.5 py-2.5 bg-surface-container-low border border-outline-crisp rounded-lg text-xs text-on-surface focus:outline-none focus:border-primary leading-relaxed"
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-6 border-t border-outline-variant">
                <Link
                  href="/salesperson/visitors"
                  className="px-5 py-2.5 bg-surface-container hover:bg-surface-bright text-slate-700 text-xs font-medium rounded-xl transition-colors"
                >
                  Back to List
                </Link>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-7 py-3 bg-primary hover:bg-primary-container text-white text-xs font-semibold rounded-xl flex items-center gap-2 shadow-md transition-all transform active:scale-[0.99] disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-4 h-4 text-blue-200" />
                  <span>{saving ? "Saving Changes..." : "Save Product Requirements & Follow-up"}</span>
                </button>
              </div>
            </section>
          </form>
        </main>
      </div>
    </div>
  );
}
