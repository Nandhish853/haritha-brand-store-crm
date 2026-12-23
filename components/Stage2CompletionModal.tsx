"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  AlertCircle,
  IndianRupee,
  Calendar,
  Clock,
  FileText,
  User,
  Phone,
  Sparkles,
  ShoppingBag,
  PhoneCall,
  CheckSquare,
} from "lucide-react";
import { PRODUCT_CATEGORIES, CUSTOMER_STATUSES, FOLLOW_UP_STATUSES } from "@/lib/utils";

interface ProductItem {
  id?: string;
  slNo: number;
  productCategory: string;
  customProduct: string;
  modelRequirement: string;
  pdiCallNo: string;
  installationCallNo: string;
  demoCallNo: string;
}

interface Stage2CompletionModalProps {
  isOpen: boolean;
  onClose: () => void;
  visitId: string;
  onSaved?: () => void;
  currentUser?: {
    id?: string;
    name?: string;
    username?: string;
  } | null;
}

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

export const Stage2CompletionModal: React.FC<Stage2CompletionModalProps> = ({
  isOpen,
  onClose,
  visitId,
  onSaved,
  currentUser,
}) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [visit, setVisit] = useState<any>(null);

  // Stage 2 Products
  const [products, setProducts] = useState<ProductItem[]>([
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

  // Stage 2 Budget
  const [budgetRange, setBudgetRange] = useState(BUDGET_RANGES[0]);
  const [budget, setBudget] = useState("");
  const [budgetNotes, setBudgetNotes] = useState("");

  // Stage 2 Estimates & Quotations
  const [estimatedValue, setEstimatedValue] = useState("");
  const [quotationShared, setQuotationShared] = useState<boolean>(false);
  const [quotationNumber, setQuotationNumber] = useState("");
  const [quotationDate, setQuotationDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [quotationAmount, setQuotationAmount] = useState("");
  const [quotationNotes, setQuotationNotes] = useState("");

  // Stage 2 Follow-ups
  const [followUp1Date, setFollowUp1Date] = useState("");
  const [followUp1Outcome, setFollowUp1Outcome] = useState("");
  const [followUp2Date, setFollowUp2Date] = useState("");
  const [followUp2Outcome, setFollowUp2Outcome] = useState("");
  const [nextFollowUpDate, setNextFollowUpDate] = useState("");
  const [followUpStatus, setFollowUpStatus] = useState("Pending");
  const [remarks, setRemarks] = useState("");

  // Sales Progress Status
  const [currentStatus, setCurrentStatus] = useState("New");
  const [lostReason, setLostReason] = useState("");

  useEffect(() => {
    if (isOpen && visitId) {
      loadVisitData();
    }
  }, [isOpen, visitId]);

  const loadVisitData = async () => {
    try {
      setLoading(true);
      setError("");
      setSuccessMessage("");

      const res = await fetch(`/api/visitors/${visitId}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to load visitor details.");
      }

      const v = data.visit;
      setVisit(v);

      // Populate existing products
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
            modelRequirement: v.modelNumber || v.requirements || "",
            pdiCallNo: "",
            installationCallNo: "",
            demoCallNo: "",
          },
        ]);
      }

      // Budget
      setBudgetRange(v.budgetRange || BUDGET_RANGES[0]);
      setBudget(v.budget || "");
      setBudgetNotes(v.budgetNotes || "");

      // Quotation
      setEstimatedValue(v.estimatedValue ? String(v.estimatedValue) : "");
      setQuotationShared(Boolean(v.quotationShared));
      setQuotationNumber(v.quotationNumber || "");
      setQuotationDate(
        v.quotationDate ? new Date(v.quotationDate).toISOString().split("T")[0] : new Date().toISOString().split("T")[0]
      );
      setQuotationAmount(v.quotationAmount ? String(v.quotationAmount) : "");
      setQuotationNotes(v.quotationNotes || "");

      // Follow-ups
      setFollowUp1Date(v.followUp1Date ? new Date(v.followUp1Date).toISOString().split("T")[0] : "");
      setFollowUp1Outcome(v.followUp1Outcome || "");
      setFollowUp2Date(v.followUp2Date ? new Date(v.followUp2Date).toISOString().split("T")[0] : "");
      setFollowUp2Outcome(v.followUp2Outcome || "");
      setNextFollowUpDate(v.nextFollowUpDate ? new Date(v.nextFollowUpDate).toISOString().split("T")[0] : "");
      setFollowUpStatus(v.followUpStatus || "Pending");
      setRemarks(v.remarks || "");

      // Customer Status
      if (v.customer?.currentStatus) {
        setCurrentStatus(v.customer.currentStatus);
      }
      if (v.customer?.lostReason) {
        setLostReason(v.customer.lostReason);
      }
    } catch (err: any) {
      setError(err.message || "Failed to load visitor details.");
    } finally {
      setLoading(false);
    }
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
    setProducts((prev) => {
      const filtered = prev.filter((_, i) => i !== index);
      return filtered.map((p, idx) => ({ ...p, slNo: idx + 1 }));
    });
  };

  const handleProductChange = (index: number, field: keyof ProductItem, val: any) => {
    setProducts((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: val };
      return updated;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    try {
      setSaving(true);

      const payload = {
        products,
        budgetRange: budgetRange === "Select Suggested Range" ? null : budgetRange,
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

      setSuccessMessage("Stage 2 details, products, and follow-ups successfully saved!");
      if (onSaved) onSaved();

      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err: any) {
      setError(err.message || "Failed to update record.");
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-white border border-outline-variant rounded-2xl shadow-elevated w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden relative">
        {/* Top Header */}
        <div className="p-4 sm:p-5 border-b border-outline-variant flex items-center justify-between bg-surface-container-lowest">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center font-bold text-sm shadow-sm">
              S2
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-headline font-semibold text-lg text-on-surface">
                  Product Requirements & Sales Follow-up
                </h3>
                {visit?.stage === "STAGE_2" ? (
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Stage 2 Completed
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-50 text-amber-700 border border-amber-200">
                    Stage 1 Submitted
                  </span>
                )}
              </div>
              <p className="text-xs text-on-surface-variant font-sans">
                {visit?.customer?.name} ({visit?.visitorId}) • Consultant: {visit?.assignedSalesperson?.name || currentUser?.name || "Assigned Rep"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scroll Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-surface-container-lowest font-sans">
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {loading ? (
            <div className="py-16 text-center text-xs font-mono text-slate-400 animate-pulse">
              Loading visitor and customer details...
            </div>
          ) : (
            <form id="stage2-form" onSubmit={handleSave} className="space-y-6">
              {/* Customer Intake Summary (Read-Only Context) */}
              <div className="p-4 rounded-xl bg-surface-container-low border border-outline-variant grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 font-mono text-[10px] block">Customer Name</span>
                  <span className="font-semibold text-slate-900">{visit?.customer?.name}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-mono text-[10px] block">Mobile Number</span>
                  <span className="font-mono text-slate-800">{visit?.customer?.phone}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-mono text-[10px] block">Purchase Timeline</span>
                  <span className="text-slate-800">{visit?.purchaseTimeline || "—"}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-mono text-[10px] block">Preferred Contact</span>
                  <span className="text-slate-800">{visit?.customer?.preferredContact || "Call"}</span>
                </div>
                {visit?.customer?.siteAddress && (
                  <div className="col-span-2 sm:col-span-4 pt-2 border-t border-slate-200/60">
                    <span className="text-slate-500 font-mono text-[10px] block">Site / Project Address</span>
                    <span className="text-slate-700">{visit?.customer?.siteAddress}</span>
                  </div>
                )}
              </div>

              {/* 1. PRODUCT & MODEL REQUIREMENTS (MULTI-PRODUCT) */}
              <div className="p-5 rounded-2xl border border-outline-variant bg-white space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4 text-primary" />
                    <h4 className="font-headline font-semibold text-sm sm:text-base text-slate-900">
                      Product & Model Requirements
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={addProductRow}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-semibold transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Another Product</span>
                  </button>
                </div>

                <div className="space-y-4">
                  {products.map((prod, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3 relative"
                    >
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-primary text-white">
                          Product #{prod.slNo}
                        </span>
                        {products.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeProductRow(idx)}
                            className="text-rose-600 hover:text-rose-800 text-xs flex items-center gap-1 font-mono"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {/* Category Dropdown */}
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] font-medium text-slate-700">
                            Product Category *
                          </label>
                          <select
                            value={prod.productCategory}
                            onChange={(e) =>
                              handleProductChange(idx, "productCategory", e.target.value)
                            }
                            className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs focus:outline-none focus:border-primary"
                          >
                            {PRODUCT_CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Model / Requirement */}
                        <div className="sm:col-span-2 lg:col-span-3 flex flex-col gap-1">
                          <label className="text-[11px] font-medium text-slate-700">
                            Model Number / Specific Requirement *
                          </label>
                          <input
                            type="text"
                            value={prod.modelRequirement}
                            onChange={(e) =>
                              handleProductChange(idx, "modelRequirement", e.target.value)
                            }
                            placeholder="e.g. Bosch Serie 6 559L Frost Free Double Door (KGN56HI30I)"
                            className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs focus:outline-none focus:border-primary"
                          />
                        </div>

                        {/* PDI Call No */}
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] font-medium text-slate-600">
                            PDI Call Number
                          </label>
                          <input
                            type="text"
                            value={prod.pdiCallNo}
                            onChange={(e) =>
                              handleProductChange(idx, "pdiCallNo", e.target.value)
                            }
                            placeholder="e.g. PDI-9001"
                            className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono focus:outline-none focus:border-primary"
                          />
                        </div>

                        {/* Installation Call No */}
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] font-medium text-slate-600">
                            Installation Call Number
                          </label>
                          <input
                            type="text"
                            value={prod.installationCallNo}
                            onChange={(e) =>
                              handleProductChange(idx, "installationCallNo", e.target.value)
                            }
                            placeholder="e.g. INS-8002"
                            className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono focus:outline-none focus:border-primary"
                          />
                        </div>

                        {/* Demo Call No */}
                        <div className="flex flex-col gap-1">
                          <label className="text-[11px] font-medium text-slate-600">
                            Demo Call Number
                          </label>
                          <input
                            type="text"
                            value={prod.demoCallNo}
                            onChange={(e) =>
                              handleProductChange(idx, "demoCallNo", e.target.value)
                            }
                            placeholder="e.g. DEM-7003"
                            className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs font-mono focus:outline-none focus:border-primary"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 2. BUDGET REQUIREMENTS */}
              <div className="p-5 rounded-2xl border border-outline-variant bg-white space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                  <IndianRupee className="w-4 h-4 text-primary" />
                  <h4 className="font-headline font-semibold text-sm sm:text-base text-slate-900">
                    Budget Requirements
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Suggested Range Dropdown */}
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-slate-700">
                      Suggested Budget Range
                    </label>
                    <select
                      value={budgetRange}
                      onChange={(e) => setBudgetRange(e.target.value)}
                      className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none focus:bg-white focus:border-primary"
                    >
                      {BUDGET_RANGES.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Custom / Manual Budget */}
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-slate-700">
                      Custom Budget Entry
                    </label>
                    <input
                      type="text"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      placeholder="e.g. ₹3,50,000 or 3-4 Lakhs"
                      className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none focus:bg-white focus:border-primary font-mono"
                    />
                  </div>

                  {/* Budget Notes */}
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-slate-700">
                      Budget Notes & Flexibility
                    </label>
                    <input
                      type="text"
                      value={budgetNotes}
                      onChange={(e) => setBudgetNotes(e.target.value)}
                      placeholder="e.g. Flexible if premium combo offer"
                      className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none focus:bg-white focus:border-primary"
                    />
                  </div>
                </div>
              </div>

              {/* 3. ESTIMATED VALUE & QUOTATION DETAILS */}
              <div className="p-5 rounded-2xl border border-outline-variant bg-white space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                  <FileText className="w-4 h-4 text-primary" />
                  <h4 className="font-headline font-semibold text-sm sm:text-base text-slate-900">
                    Estimated Deal Value & Quotation Status
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Estimated Value */}
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-slate-700">
                      Estimated Deal Value (INR)
                    </label>
                    <input
                      type="number"
                      value={estimatedValue}
                      onChange={(e) => setEstimatedValue(e.target.value)}
                      placeholder="e.g. 245000"
                      className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:bg-white focus:border-primary"
                    />
                  </div>

                  {/* Quotation Shared Dropdown */}
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-slate-700">
                      Quotation Shared?
                    </label>
                    <select
                      value={quotationShared ? "Yes" : "No"}
                      onChange={(e) => setQuotationShared(e.target.value === "Yes")}
                      className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none focus:bg-white focus:border-primary"
                    >
                      <option value="No">No</option>
                      <option value="Yes">Yes — Quotation Provided</option>
                    </select>
                  </div>

                  {/* Quotation Amount */}
                  {quotationShared && (
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-medium text-slate-700">
                        Quotation Amount (INR)
                      </label>
                      <input
                        type="number"
                        value={quotationAmount}
                        onChange={(e) => setQuotationAmount(e.target.value)}
                        placeholder="e.g. 235000"
                        className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:bg-white focus:border-primary"
                      />
                    </div>
                  )}

                  {/* Quotation Number */}
                  {quotationShared && (
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-medium text-slate-700">
                        Quotation Reference #
                      </label>
                      <input
                        type="text"
                        value={quotationNumber}
                        onChange={(e) => setQuotationNumber(e.target.value)}
                        placeholder="e.g. QT-2026-081"
                        className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:bg-white focus:border-primary"
                      />
                    </div>
                  )}

                  {/* Quotation Date */}
                  {quotationShared && (
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-medium text-slate-700">
                        Quotation Date
                      </label>
                      <input
                        type="date"
                        value={quotationDate}
                        onChange={(e) => setQuotationDate(e.target.value)}
                        className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none focus:bg-white focus:border-primary"
                      />
                    </div>
                  )}

                  {/* Quotation Notes */}
                  {quotationShared && (
                    <div className="sm:col-span-3 flex flex-col gap-1">
                      <label className="text-xs font-medium text-slate-700">
                        Quotation Notes & Discounts
                      </label>
                      <input
                        type="text"
                        value={quotationNotes}
                        onChange={(e) => setQuotationNotes(e.target.value)}
                        placeholder="e.g. Includes 5% package discount, valid for 15 days."
                        className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none focus:bg-white focus:border-primary"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* 4. FOLLOW-UP REQUIREMENTS */}
              <div className="p-5 rounded-2xl border border-outline-variant bg-white space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <PhoneCall className="w-4 h-4 text-primary" />
                    <h4 className="font-headline font-semibold text-sm sm:text-base text-slate-900">
                      Follow-up Interactions & Next Steps
                    </h4>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500">
                    Logged by: {currentUser?.name || "Consultant"}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Follow-up 1 */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col gap-2">
                    <span className="text-[11px] font-semibold text-primary font-mono">
                      Follow-up 1 Interaction
                    </span>
                    <input
                      type="date"
                      value={followUp1Date}
                      onChange={(e) => setFollowUp1Date(e.target.value)}
                      className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                    />
                    <textarea
                      rows={2}
                      value={followUp1Outcome}
                      onChange={(e) => setFollowUp1Outcome(e.target.value)}
                      placeholder="Outcome & customer discussion points for interaction 1..."
                      className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                    />
                  </div>

                  {/* Follow-up 2 */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col gap-2">
                    <span className="text-[11px] font-semibold text-primary font-mono">
                      Follow-up 2 Interaction
                    </span>
                    <input
                      type="date"
                      value={followUp2Date}
                      onChange={(e) => setFollowUp2Date(e.target.value)}
                      className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                    />
                    <textarea
                      rows={2}
                      value={followUp2Outcome}
                      onChange={(e) => setFollowUp2Outcome(e.target.value)}
                      placeholder="Outcome & customer discussion points for interaction 2..."
                      className="px-2.5 py-1.5 bg-white border border-slate-300 rounded text-xs"
                    />
                  </div>

                  {/* Next Follow-up Date */}
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-slate-700">
                      Next Follow-up Scheduled Date
                    </label>
                    <input
                      type="date"
                      value={nextFollowUpDate}
                      onChange={(e) => setNextFollowUpDate(e.target.value)}
                      className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                    />
                  </div>

                  {/* Follow-up Status */}
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-slate-700">
                      Follow-up Status
                    </label>
                    <select
                      value={followUpStatus}
                      onChange={(e) => setFollowUpStatus(e.target.value)}
                      className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                    >
                      {FOLLOW_UP_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Remarks */}
                  <div className="sm:col-span-2 flex flex-col gap-1">
                    <label className="text-xs font-medium text-slate-700">
                      General Consultation Remarks / Customer Preferences
                    </label>
                    <textarea
                      rows={2}
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="e.g. Looking for black glass finish appliances, kitchen handover scheduled for next month..."
                      className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* 5. SALES PROGRESS STATUS */}
              <div className="p-5 rounded-2xl border border-outline-variant bg-white space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                  <CheckSquare className="w-4 h-4 text-primary" />
                  <h4 className="font-headline font-semibold text-sm sm:text-base text-slate-900">
                    Sales Pipeline Progress
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-medium text-slate-700">
                      Current Opportunity Status *
                    </label>
                    <select
                      value={currentStatus}
                      onChange={(e) => setCurrentStatus(e.target.value)}
                      className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium"
                    >
                      {SALES_PROGRESS_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  {currentStatus === "Lost" && (
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-medium text-rose-700">
                        Reason for Lost Opportunity *
                      </label>
                      <input
                        type="text"
                        value={lostReason}
                        onChange={(e) => setLostReason(e.target.value)}
                        placeholder="e.g. Bought competitor model / Price barrier"
                        className="px-3 py-2 bg-rose-50 border border-rose-300 text-rose-900 rounded-lg text-xs"
                      />
                    </div>
                  )}
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 bg-surface-container-low border-t border-outline-variant flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-200 transition-colors"
          >
            Cancel
          </button>

          <button
            type="submit"
            form="stage2-form"
            disabled={saving || loading}
            className="px-6 py-2.5 bg-primary hover:bg-primary-container text-white text-xs font-medium rounded-lg flex items-center gap-2 shadow-sm transition-all transform active:scale-[0.99] disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-4 h-4 text-blue-200" />
            <span>{saving ? "Saving Stage 2 Details..." : "Save & Complete Stage 2"}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
