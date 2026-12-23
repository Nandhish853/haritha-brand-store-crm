"use client";

import React, { useState } from "react";
import { X, Calendar, Phone, MessageSquare, Clock } from "lucide-react";
import { CONTACT_METHODS, CUSTOMER_STATUSES } from "@/lib/utils";

interface FollowUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  customer: {
    id: string;
    name: string;
    phone: string;
    currentStatus: string;
  };
}

export const FollowUpModal: React.FC<FollowUpModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  customer,
}) => {
  const [contactMethod, setContactMethod] = useState("Phone call");
  const [outcome, setOutcome] = useState("Discussed product specifications");
  const [notes, setNotes] = useState("");
  const [statusAtFollowUp, setStatusAtFollowUp] = useState(
    customer.currentStatus === "New" ? "Interested" : customer.currentStatus
  );
  const [nextFollowUpDate, setNextFollowUpDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes.trim()) {
      setError("Please provide conversation notes.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const res = await fetch("/api/followups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: customer.id,
          contactMethod,
          outcome,
          notes,
          statusAtFollowUp,
          nextFollowUpDate: nextFollowUpDate || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to log follow-up");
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
        <div className="px-6 py-4 bg-primary text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-blue-300" />
            <h3 className="font-headline font-semibold text-lg">Log Follow-up Interaction</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Customer Context Bar */}
        <div className="px-6 py-3 bg-surface border-b border-outline-variant flex items-center justify-between text-xs">
          <div>
            <span className="text-slate-500 font-sans">Customer: </span>
            <span className="font-semibold text-on-surface">{customer.name}</span>
          </div>
          <div className="flex items-center gap-1 font-mono text-slate-600">
            <Phone className="w-3 h-3 text-slate-400" />
            <span>{customer.phone}</span>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          )}

          {/* Contact Method */}
          <div>
            <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1.5">
              Contact Method
            </label>
            <div className="grid grid-cols-3 gap-2">
              {CONTACT_METHODS.slice(0, 3).map((method) => (
                <button
                  type="button"
                  key={method}
                  onClick={() => setContactMethod(method)}
                  className={`py-2 px-3 text-xs font-medium rounded-lg border text-center transition-all ${
                    contactMethod === method
                      ? "bg-primary text-white border-primary shadow-sm"
                      : "bg-white text-slate-700 border-outline-variant hover:bg-slate-50"
                  }`}
                >
                  {method}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {CONTACT_METHODS.slice(3).map((method) => (
                <button
                  type="button"
                  key={method}
                  onClick={() => setContactMethod(method)}
                  className={`py-2 px-3 text-xs font-medium rounded-lg border text-center transition-all ${
                    contactMethod === method
                      ? "bg-primary text-white border-primary shadow-sm"
                      : "bg-white text-slate-700 border-outline-variant hover:bg-slate-50"
                  }`}
                >
                  {method}
                </button>
              ))}
            </div>
          </div>

          {/* Outcome Quick Select */}
          <div>
            <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1.5">
              Interaction Summary / Outcome
            </label>
            <input
              type="text"
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              placeholder="e.g. Call answered, reviewed pricing, sent product catalogue"
              required
              className="w-full px-3.5 py-2.5 bg-white border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary shadow-sm"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1.5">
              Conversation Notes & Customer Feedback *
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Detailed notes on what customer said, their objections, preferences, and next steps..."
              required
              className="w-full px-3.5 py-2.5 bg-white border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary shadow-sm"
            />
          </div>

          {/* Status Update & Next Date Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1.5">
                Update Customer Status
              </label>
              <select
                value={statusAtFollowUp}
                onChange={(e) => setStatusAtFollowUp(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-primary shadow-sm"
              >
                {CUSTOMER_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1.5">
                Next Follow-up Date
              </label>
              <input
                type="date"
                value={nextFollowUpDate}
                onChange={(e) => setNextFollowUpDate(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
                className="w-full px-3 py-2 bg-white border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-primary shadow-sm"
              />
            </div>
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
              className="px-5 py-2.5 bg-primary hover:bg-primary-container text-white font-medium text-sm rounded-lg shadow-sm transition-all disabled:opacity-50"
            >
              {loading ? "Recording..." : "Save Follow-up Entry"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
