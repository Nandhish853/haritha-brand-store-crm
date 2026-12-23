"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import {
  Store,
  Plus,
  Edit,
  Building,
  Phone,
  MapPin,
  Users,
  Layers,
  IndianRupee,
  X,
  CheckCircle,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

export default function AdminStoresPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [stores, setStores] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedStore, setSelectedStore] = useState<any>(null);

  // Form states
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState("");

  const loadStores = async () => {
    try {
      setLoading(true);
      const [resAuth, resStores] = await Promise.all([
        fetch("/api/auth/me"),
        fetch("/api/stores"),
      ]);

      const authData = await resAuth.json();
      if (!authData?.authenticated || authData?.user?.role !== "ADMIN") {
        router.push("/login");
        return;
      }
      setCurrentUser(authData?.user);

      const storeData = await resStores.json();
      if (storeData.stores) setStores(storeData.stores);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStores();
  }, [router]);

  const handleAddStore = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      setActionError("");

      const res = await fetch("/api/stores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, code, address, phone }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create store");

      setShowAddModal(false);
      setName("");
      setCode("");
      setAddress("");
      setPhone("");
      loadStores();
    } catch (err: any) {
      setActionError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleEditStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStore) return;

    try {
      setActionLoading(true);
      setActionError("");

      const res = await fetch("/api/stores", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedStore.id,
          name,
          address,
          phone,
          isActive,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update store");

      setShowEditModal(false);
      setSelectedStore(null);
      loadStores();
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
          title="Store Branch Management"
          subtitle="Manage showroom retail locations, addresses, assigned staff counts and store performance"
          user={currentUser}
          actions={
            <button
              onClick={() => {
                setActionError("");
                setShowAddModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-primary hover:bg-primary-container text-white font-medium text-xs rounded-lg shadow-sm transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add New Branch</span>
            </button>
          }
        />

        <main className="p-6 lg:p-8 max-w-7xl w-full mx-auto flex flex-col gap-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {stores.map((s) => (
              <div
                key={s.id}
                className="bg-white border border-outline-variant rounded-2xl p-6 shadow-subtle flex flex-col justify-between relative overflow-hidden hover:-translate-y-0.5 hover:shadow-card transition-all duration-200"
              >
                <div className="h-1 bg-gradient-to-r from-primary via-blue-700 to-amber-500 absolute top-0 left-0 right-0" />
                <div className="pt-2">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface border border-outline-variant text-primary font-bold">
                        {s.code}
                      </span>
                      <h3 className="font-headline font-semibold text-xl text-on-surface mt-1">
                        {s.name}
                      </h3>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-medium ${
                        s.isActive
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {s.isActive ? "OPERATIONAL" : "INACTIVE"}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs text-slate-600 my-4">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{s.address}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <span className="font-mono">{s.phone}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 py-3 border-y border-slate-100 text-center text-xs">
                    <div>
                      <span className="text-[10px] font-mono text-slate-400 block uppercase">
                        Staff
                      </span>
                      <span className="font-semibold text-slate-900 font-mono">
                        {s.usersCount} reps
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-mono text-slate-400 block uppercase">
                        Visits
                      </span>
                      <span className="font-semibold text-slate-900 font-mono">
                        {s.visitsCount}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-mono text-slate-400 block uppercase">
                        Orders
                      </span>
                      <span className="font-semibold text-emerald-700 font-mono">
                        {s.salesCount}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-mono text-[11px]">Total Revenue:</span>
                    <span className="font-bold font-mono text-slate-900">
                      {formatCurrency(s.totalRevenue)}
                    </span>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-end">
                  <button
                    onClick={() => {
                      setSelectedStore(s);
                      setName(s.name);
                      setAddress(s.address);
                      setPhone(s.phone);
                      setIsActive(s.isActive);
                      setActionError("");
                      setShowEditModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-outline-variant hover:bg-slate-50 text-slate-700 text-xs font-medium"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>Edit Store Details</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>

      {/* ADD STORE MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-outline-variant overflow-hidden">
            <div className="px-6 py-4 bg-primary text-white flex items-center justify-between">
              <h3 className="font-headline font-semibold text-lg">Add New Store Branch</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-300 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddStore} className="p-6 flex flex-col gap-4">
              {actionError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {actionError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                    Store Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Indiranagar"
                    required
                    className="w-full px-3 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                    Store Code *
                  </label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="BLR-IN"
                    required
                    className="w-full px-3 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface font-mono uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                  Physical Address *
                </label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="100 Feet Rd, Indiranagar, Bengaluru, Karnataka 560038"
                  required
                  className="w-full px-3 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                  Contact Phone Number *
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 80 4123 4567"
                  required
                  className="w-full px-3 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-sm text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2.5 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-container disabled:opacity-50"
                >
                  {actionLoading ? "Adding..." : "Add Store"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT STORE MODAL */}
      {showEditModal && selectedStore && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-outline-variant overflow-hidden">
            <div className="px-6 py-4 bg-primary text-white flex items-center justify-between">
              <h3 className="font-headline font-semibold text-lg">Edit Store Branch</h3>
              <button onClick={() => setShowEditModal(false)} className="text-slate-300 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditStore} className="p-6 flex flex-col gap-4">
              {actionError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {actionError}
                </div>
              )}

              <div>
                <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                  Store Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                  Address
                </label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-medium text-slate-700 uppercase tracking-wider mb-1">
                  Phone
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-surface border border-outline-crisp rounded-lg text-sm text-on-surface font-mono"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="storeActiveToggle"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 rounded text-primary accent-primary"
                />
                <label htmlFor="storeActiveToggle" className="text-xs font-semibold text-slate-800">
                  Store Active / Operational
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
    </div>
  );
}
