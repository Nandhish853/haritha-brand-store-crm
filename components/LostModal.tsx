"use client";

import React, { useState } from "react";
import { X, UserX } from "lucide-react";
import { LOST_REASONS } from "@/lib/utils";

interface LostModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  customer: {
    id: string;
    name: string;
  };
}

export const LostModal: React.FC<LostModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  customer,
}) => {
  const [lostReason, setLostReason] = useState<string>(LOST_REASONS[0]);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setLoading(true);
      setError("");

      const res = await fetch(`/api/customers/${customer.id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "Lost",
          lostReason,
          notes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update status");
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
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-outline-variant overflow-hidden">
        <div className="px-6 py-4 bg-rose-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserX className="w-5 h-5 text-rose-300" />
            <h3 className="font-headline font-semibold text-lg">Mark Opportunity as Lost</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-rose-200 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-3 bg-rose-50 border-b border-rose-100 text-xs text-rose-800">
          Updating status for <span className="font-semibold">{customer.name}</span>. Historical follow-up timeline will be preserved.
        </div>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1.5">
              Primary Loss Reason *
            </label>
            <select
              value={lostReason}
              onChange={(e) => setLostReason(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-rose-700 shadow-sm"
            >
              {LOST_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1.5">
              Loss Explanation / Competitor Details
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Purchased Samsung bespoke French door refrigerator due to ₹5,000 cash discount at another store..."
              className="w-full px-3.5 py-2.5 bg-white border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-rose-700 shadow-sm"
            />
          </div>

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
              className="px-5 py-2.5 bg-rose-700 hover:bg-rose-800 text-white font-medium text-sm rounded-lg shadow-sm transition-all disabled:opacity-50"
            >
              {loading ? "Updating..." : "Mark as Lost"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
