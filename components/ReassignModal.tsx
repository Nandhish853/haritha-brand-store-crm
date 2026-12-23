"use client";

import React, { useState, useEffect } from "react";
import { X, UserCheck } from "lucide-react";

interface ReassignModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  customer: {
    id: string;
    name: string;
    currentSalesperson?: string | null;
  };
}

export const ReassignModal: React.FC<ReassignModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  customer,
}) => {
  const [salespeople, setSalespeople] = useState<{ id: string; name: string; store?: { name: string } }[]>([]);
  const [targetSalespersonId, setTargetSalespersonId] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      fetch("/api/salespeople?activeOnly=true")
        .then((r) => r.json())
        .then((data) => {
          if (data.salespeople) {
            setSalespeople(data.salespeople);
            if (data.salespeople.length > 0) {
              setTargetSalespersonId(data.salespeople[0].id);
            }
          }
        })
        .catch(console.error);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetSalespersonId) {
      setError("Please select a target salesperson.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const res = await fetch(`/api/customers/${customer.id}/reassign`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          newSalespersonId: targetSalespersonId,
          reason: reason || "Administrative workload balancing",
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to reassign customer");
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
        <div className="px-6 py-4 bg-primary text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-blue-300" />
            <h3 className="font-headline font-semibold text-lg">Reassign Salesperson</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-3 bg-surface border-b border-outline-variant text-xs text-slate-600">
          Reassigning <span className="font-semibold text-on-surface">{customer.name}</span>
          {customer.currentSalesperson && (
            <span> (currently: {customer.currentSalesperson})</span>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1.5">
              Select New Assigned Salesperson *
            </label>
            <select
              value={targetSalespersonId}
              onChange={(e) => setTargetSalespersonId(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-primary shadow-sm"
              required
            >
              {salespeople.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.name} {sp.store ? `(${sp.store.name})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1.5">
              Reason for Reassignment
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Salesperson on leave, customer request, branch relocation"
              className="w-full px-3.5 py-2.5 bg-white border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-primary shadow-sm"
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
              className="px-5 py-2.5 bg-primary hover:bg-primary-container text-white font-medium text-sm rounded-lg shadow-sm transition-all disabled:opacity-50"
            >
              {loading ? "Reassigning..." : "Confirm Reassignment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
