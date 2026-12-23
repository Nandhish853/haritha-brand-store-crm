"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import {
  Briefcase,
  UserPlus,
  KeyRound,
  UserCheck,
  UserX,
  Edit,
  ArrowRightLeft,
  X,
  CheckCircle,
  AlertCircle,
  Building,
  Phone,
  Layers,
} from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function SalespersonManagementPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [salespeople, setSalespeople] = useState<any[]>([]);
  const [stores, setStores] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);

  const [selectedRep, setSelectedRep] = useState<any>(null);

  // Add Form
  const [addName, setAddName] = useState("");
  const [addUsername, setAddUsername] = useState("");
  const [addEmail, setAddEmail] = useState("");
  const [addPassword, setAddPassword] = useState("");
  const [addStoreId, setAddStoreId] = useState("");

  // Edit Form
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editStoreId, setEditStoreId] = useState("");
  const [editIsActive, setEditIsActive] = useState(true);

  // Reset Password Form
  const [newPassword, setNewPassword] = useState("");

  // Transfer Form
  const [targetRepId, setTargetRepId] = useState("");
  const [transferReason, setTransferReason] = useState("");
  const [deactivateAfterTransfer, setDeactivateAfterTransfer] = useState(true);

  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      const [resAuth, resStaff, resStores] = await Promise.all([
        fetch("/api/auth/me"),
        fetch("/api/salespeople"),
        fetch("/api/stores"),
      ]);

      const authData = await resAuth.json();
      if (!authData?.authenticated || authData?.user?.role !== "ADMIN") {
        router.push("/login");
        return;
      }
      setCurrentUser(authData?.user);

      const staffData = await resStaff.json();
      if (staffData.salespeople) setSalespeople(staffData.salespeople);

      const storeData = await resStores.json();
      if (storeData.stores) {
        setStores(storeData.stores);
        if (!addStoreId && storeData.stores.length > 0) {
          setAddStoreId(storeData.stores[0].id);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [router]);

  const handleCreateSalesperson = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      setActionError("");

      const res = await fetch("/api/salespeople", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: addName,
          username: addUsername,
          email: addEmail,
          password: addPassword,
          storeId: addStoreId,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create salesperson");

      setShowAddModal(false);
      setAddName("");
      setAddUsername("");
      setAddEmail("");
      setAddPassword("");
      loadData();
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateSalesperson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRep) return;

    try {
      setActionLoading(true);
      setActionError("");

      const res = await fetch("/api/salespeople", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedRep.id,
          name: editName,
          email: editEmail,
          storeId: editStoreId,
          isActive: editIsActive,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update account");

      setShowEditModal(false);
      setSelectedRep(null);
      loadData();
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRep) return;

    try {
      setActionLoading(true);
      setActionError("");

      const res = await fetch(`/api/salespeople/${selectedRep.id}/password`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to reset password");

      setActionSuccess(`Password updated for ${selectedRep.name}!`);
      setTimeout(() => {
        setShowPasswordModal(false);
        setSelectedRep(null);
        setNewPassword("");
        setActionSuccess("");
      }, 1200);
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleTransferCustomers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRep || !targetRepId) return;

    try {
      setActionLoading(true);
      setActionError("");

      const res = await fetch(`/api/salespeople/${selectedRep.id}/transfer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetSalespersonId: targetRepId,
          reason: transferReason || "Staff reassignment / account deactivation",
          deactivateSource: deactivateAfterTransfer,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Transfer failed");

      setActionSuccess(data.message);
      setTimeout(() => {
        setShowTransferModal(false);
        setSelectedRep(null);
        setTransferReason("");
        setActionSuccess("");
        loadData();
      }, 1500);
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center font-mono text-xs text-slate-500 animate-pulse">
        Verifying administrator session credentials...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col lg:flex-row">
      <Sidebar user={currentUser} />

      <div className="flex-1 lg:pl-72 flex flex-col min-w-0">
        <Header
          title="Sales Staff Management"
          subtitle="Configure salesperson accounts, assign retail branches, reset passwords and balance customer pipelines"
          user={currentUser}
          actions={
            <button
              onClick={() => {
                setActionError("");
                setShowAddModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-primary hover:bg-primary-container text-white font-medium text-xs rounded-lg shadow-sm transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add Salesperson</span>
            </button>
          }
        />

        <main className="p-6 lg:p-8 max-w-7xl w-full mx-auto flex flex-col gap-6">
          {/* Salespeople Directory Table */}
          <div className="bg-white border border-outline-variant rounded-2xl shadow-subtle overflow-hidden relative">
            <div className="h-1 bg-gradient-to-r from-primary via-blue-700 to-amber-500" />
            <div className="table-container">
              <table className="w-full text-left text-xs">
                <thead className="bg-surface text-slate-600 font-mono uppercase text-[11px] border-b border-outline-variant">
                  <tr>
                    <th className="py-3.5 px-4">Salesperson</th>
                    <th className="py-3.5 px-4">Store Node</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Assigned Customers</th>
                    <th className="py-3.5 px-4">Follow-ups Logged</th>
                    <th className="py-3.5 px-4">Sales Recorded</th>
                    <th className="py-3.5 px-4">Total Revenue</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-500 font-mono">
                        Loading staff roster...
                      </td>
                    </tr>
                  ) : salespeople.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-500 font-mono">
                        No salespeople created yet. Click &quot;Add Salesperson&quot; above to create accounts.
                      </td>
                    </tr>
                  ) : (
                    salespeople.map((sp) => (
                      <tr key={sp.id} className="hover:bg-slate-50/50">
                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-slate-900 block">{sp.name}</span>
                          <span className="text-[11px] font-mono text-slate-500">
                            @{sp.username} • {sp.email}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-700">
                          {sp.store ? `${sp.store.name} (${sp.store.code})` : "Unassigned"}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-medium ${
                              sp.isActive
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-slate-100 text-slate-600 border border-slate-200"
                            }`}
                          >
                            {sp.isActive ? "ACTIVE" : "INACTIVE"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-semibold">
                          {sp.customersCount}
                        </td>
                        <td className="py-3.5 px-4 font-mono">
                          {sp.followUpsCount}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-semibold text-emerald-700">
                          {sp.salesCount}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                          {formatCurrency(sp.totalSalesAmount)}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => {
                                setSelectedRep(sp);
                                setEditName(sp.name);
                                setEditEmail(sp.email);
                                setEditStoreId(sp.storeId || "");
                                setEditIsActive(sp.isActive);
                                setActionError("");
                                setShowEditModal(true);
                              }}
                              className="p-1.5 rounded-lg bg-surface hover:bg-slate-100 text-slate-700"
                              title="Edit Details"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => {
                                setSelectedRep(sp);
                                setNewPassword("");
                                setActionError("");
                                setShowPasswordModal(true);
                              }}
                              className="p-1.5 rounded-lg bg-surface hover:bg-slate-100 text-slate-700"
                              title="Reset Password"
                            >
                              <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                            </button>

                            <button
                              onClick={() => {
                                setSelectedRep(sp);
                                const other = salespeople.find((s) => s.id !== sp.id && s.isActive);
                                setTargetRepId(other ? other.id : "");
                                setTransferReason("");
                                setActionError("");
                                setShowTransferModal(true);
                              }}
                              className="p-1.5 rounded-lg bg-surface hover:bg-slate-100 text-slate-700"
                              title="Transfer Customer Pipeline"
                            >
                              <ArrowRightLeft className="w-3.5 h-3.5 text-blue-600" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>

      {/* MODAL 1: ADD SALESPERSON */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-outline-variant overflow-hidden">
            <div className="px-6 py-4 bg-primary text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-blue-300" />
                <h3 className="font-headline font-semibold text-lg">Add Sales Representative</h3>
              </div>
              <button onClick={() => setShowAddModal(false)} className="text-slate-300 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSalesperson} className="p-6 flex flex-col gap-4">
              {actionError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {actionError}
                </div>
              )}

              <div>
                <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={addName}
                  onChange={(e) => setAddName(e.target.value)}
                  placeholder="e.g. Anand Sharma"
                  required
                  className="w-full px-3 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-primary shadow-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                  Username *
                </label>
                <input
                  type="text"
                  value={addUsername}
                  onChange={(e) => setAddUsername(e.target.value)}
                  placeholder="anand.s"
                  required
                  className="w-full px-3 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-primary shadow-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                  Work Email *
                </label>
                <input
                  type="email"
                  value={addEmail}
                  onChange={(e) => setAddEmail(e.target.value)}
                  placeholder="anand@brandstore.internal"
                  required
                  className="w-full px-3 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-primary shadow-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                  Initial Password (min 6 chars) *
                </label>
                <input
                  type="password"
                  value={addPassword}
                  onChange={(e) => setAddPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={6}
                  className="w-full px-3 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-primary shadow-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                  Store Location *
                </label>
                <select
                  value={addStoreId}
                  onChange={(e) => setAddStoreId(e.target.value)}
                  className="w-full px-3 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface focus:outline-none focus:border-primary shadow-sm"
                >
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-sm text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2.5 bg-primary text-white text-sm font-medium rounded-lg shadow-sm hover:bg-primary-container disabled:opacity-50"
                >
                  {actionLoading ? "Creating..." : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDIT SALESPERSON */}
      {showEditModal && selectedRep && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-outline-variant overflow-hidden">
            <div className="px-6 py-4 bg-primary text-white flex items-center justify-between">
              <h3 className="font-headline font-semibold text-lg">Edit Staff Profile</h3>
              <button onClick={() => setShowEditModal(false)} className="text-slate-300 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateSalesperson} className="p-6 flex flex-col gap-4">
              {actionError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {actionError}
                </div>
              )}

              <div>
                <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                  Store Location
                </label>
                <select
                  value={editStoreId}
                  onChange={(e) => setEditStoreId(e.target.value)}
                  className="w-full px-3 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface"
                >
                  <option value="">-- No Store Assigned --</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="isActiveToggle"
                  checked={editIsActive}
                  onChange={(e) => setEditIsActive(e.target.checked)}
                  className="w-4 h-4 rounded text-primary accent-primary"
                />
                <label htmlFor="isActiveToggle" className="text-xs font-semibold text-slate-800">
                  Account Active (Uncheck to deactivate staff access)
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 text-sm text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 bg-primary text-white text-sm font-medium rounded-lg"
                >
                  {actionLoading ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: RESET PASSWORD */}
      {showPasswordModal && selectedRep && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl border border-outline-variant overflow-hidden">
            <div className="px-6 py-4 bg-amber-800 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-amber-200" />
                <h3 className="font-headline font-semibold text-base">Reset Staff Password</h3>
              </div>
              <button onClick={() => setShowPasswordModal(false)} className="text-amber-200 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleResetPassword} className="p-6 flex flex-col gap-4">
              <p className="text-xs text-slate-600">
                Set a new password for <strong className="text-slate-900">{selectedRep.name}</strong> (@{selectedRep.username}).
              </p>

              {actionError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {actionError}
                </div>
              )}

              {actionSuccess && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
                  {actionSuccess}
                </div>
              )}

              <div>
                <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                  New Password (min 6 chars)
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={6}
                  className="w-full px-3 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  className="px-4 py-2 text-sm text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 bg-amber-700 text-white text-sm font-medium rounded-lg hover:bg-amber-800 disabled:opacity-50"
                >
                  {actionLoading ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: TRANSFER ACTIVE CUSTOMERS */}
      {showTransferModal && selectedRep && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-outline-variant overflow-hidden">
            <div className="px-6 py-4 bg-blue-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ArrowRightLeft className="w-5 h-5 text-blue-300" />
                <h3 className="font-headline font-semibold text-lg">Transfer Active Pipeline</h3>
              </div>
              <button onClick={() => setShowTransferModal(false)} className="text-slate-300 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 py-3 bg-blue-50 border-b border-blue-100 text-xs text-blue-900">
              Transferring active customers from <strong className="font-semibold">{selectedRep.name}</strong> ({selectedRep.customersCount} leads assigned).
            </div>

            <form onSubmit={handleTransferCustomers} className="p-6 flex flex-col gap-4">
              {actionError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {actionError}
                </div>
              )}

              {actionSuccess && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
                  {actionSuccess}
                </div>
              )}

              <div>
                <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                  Target Sales Representative *
                </label>
                <select
                  value={targetRepId}
                  onChange={(e) => setTargetRepId(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface"
                >
                  <option value="">-- Select Target Salesperson --</option>
                  {salespeople
                    .filter((s) => s.id !== selectedRep.id && s.isActive)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.store?.name || "General"})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                  Reason for Transfer
                </label>
                <input
                  type="text"
                  value={transferReason}
                  onChange={(e) => setTransferReason(e.target.value)}
                  placeholder="e.g. Salesperson resignation, store transfer, workload rebalancing"
                  className="w-full px-3.5 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="deactivateSourceCheck"
                  checked={deactivateAfterTransfer}
                  onChange={(e) => setDeactivateAfterTransfer(e.target.checked)}
                  className="w-4 h-4 rounded text-primary accent-primary"
                />
                <label htmlFor="deactivateSourceCheck" className="text-xs text-slate-700 select-none">
                  Also deactivate {selectedRep.name}&apos;s account after transferring pipeline.
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  className="px-4 py-2 text-sm text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2.5 bg-blue-700 text-white text-sm font-medium rounded-lg hover:bg-blue-800 disabled:opacity-50"
                >
                  {actionLoading ? "Transferring..." : "Confirm & Transfer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
