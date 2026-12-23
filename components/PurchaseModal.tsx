"use client";

import React, { useState } from "react";
import { X, CheckCircle2, IndianRupee } from "lucide-react";
import { PRODUCT_CATEGORIES } from "@/lib/utils";

interface PurchaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  customer: {
    id: string;
    name: string;
    phone: string;
  };
}

export const PurchaseModal: React.FC<PurchaseModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  customer,
}) => {
  const [productSold, setProductSold] = useState("");
  const [category, setCategory] = useState<string>(PRODUCT_CATEGORIES[0]);
  const [amount, setAmount] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productSold.trim() || !amount) {
      setError("Product sold and sales amount are required.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const res = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: customer.id,
          productSold,
          category,
          amount: parseFloat(amount),
          invoiceNumber: invoiceNumber || null,
          purchaseDate: purchaseDate ? new Date(purchaseDate) : new Date(),
          notes: notes || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to record sale");
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-outline-variant overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-emerald-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-300" />
            <h3 className="font-headline font-semibold text-lg">Record Customer Purchase</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-emerald-200 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Customer Context Bar */}
        <div className="px-6 py-3 bg-emerald-50/60 border-b border-emerald-100 flex items-center justify-between text-xs text-emerald-900">
          <div>
            <span>Customer: </span>
            <span className="font-semibold">{customer.name}</span>
          </div>
          <span className="font-mono text-emerald-700">{customer.phone}</span>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1.5">
                Product Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-emerald-700 shadow-sm"
              >
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1.5">
                Purchase Date *
              </label>
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                required
                className="w-full px-3 py-2 bg-white border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-emerald-700 shadow-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1.5">
              Product Sold / Model Details *
            </label>
            <input
              type="text"
              value={productSold}
              onChange={(e) => setProductSold(e.target.value)}
              placeholder="e.g. Bosch Series 6 Front Load 8kg (WAJ2846WIN)"
              required
              className="w-full px-3.5 py-2.5 bg-white border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-emerald-700 shadow-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1.5">
                Sales Amount (₹ INR) *
              </label>
              <div className="relative flex items-center">
                <IndianRupee className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                <input
                  type="number"
                  step="1"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="54990"
                  required
                  className="w-full pl-9 pr-3 py-2 bg-white border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-emerald-700 shadow-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1.5">
                Invoice / Bill Number
              </label>
              <input
                type="text"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                placeholder="e.g. INV-2026-9042"
                className="w-full px-3 py-2 bg-white border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-emerald-700 shadow-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1.5">
              Transaction Notes / Warranty / Delivery Remarks
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Extended warranty purchased, installation scheduled for tomorrow..."
              className="w-full px-3.5 py-2 bg-white border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-emerald-700 shadow-sm"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-medium text-sm rounded-lg shadow-sm transition-all disabled:opacity-50"
            >
              {loading ? "Recording..." : "Confirm & Mark Purchased"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
