"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Calendar,
  CheckCircle2,
  AlertCircle,
  Phone,
  Mail,
  MapPin,
  Building,
  User,
  Clock,
  Sparkles,
  ShieldCheck,
  Send,
  Copy,
  Check,
  Store,
  Layers,
  Search,
  ChevronDown,
  X,
  UserCheck,
} from "lucide-react";
import { isValidIndianMobile, cleanIndianMobile, isValidEmail } from "@/lib/utils";

interface SalespersonOption {
  id: string;
  name: string;
  username?: string;
  storeId: string;
  storeName: string;
  storeCode?: string;
  storeAddress?: string;
  displayText: string;
}

interface StoreOption {
  id: string;
  name: string;
  code: string;
  address: string;
}

function PublicVisitorFormContent() {
  const searchParams = useSearchParams();
  const refParam = searchParams.get("ref") || "";

  // Referrer Info & Dynamic Salespeople List
  const [referrer, setReferrer] = useState<any>(null);
  const [salespeople, setSalespeople] = useState<SalespersonOption[]>([]);
  const [stores, setStores] = useState<StoreOption[]>([]);
  const [selectedSalespersonId, setSelectedSalespersonId] = useState("");
  const [selectedStoreFilter, setSelectedStoreFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Form State
  const todayFormatted = new Date().toISOString().split("T")[0];
  const [visitDate] = useState(todayFormatted);

  // Section A: Customer Details
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [alternatePhone, setAlternatePhone] = useState("");
  const [email, setEmail] = useState("");
  const [siteAddress, setSiteAddress] = useState("");
  const [billingAddress, setBillingAddress] = useState("");
  const [sameAsSiteAddress, setSameAsSiteAddress] = useState(false);
  const [architect, setArchitect] = useState("");
  const [kitchenVendor, setKitchenVendor] = useState("");
  const [builderProject, setBuilderProject] = useState("");

  // Section B: Timeline & Contact Preferences
  const [purchaseTimeline, setPurchaseTimeline] = useState("Immediate");
  const [preferredContact, setPreferredContact] = useState("Call");

  // Submission Status
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submittedData, setSubmittedData] = useState<any>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  // Fetch active salespeople, stores, and referrer details
  useEffect(() => {
    fetch(`/api/public/visitor-form${refParam ? `?ref=${encodeURIComponent(refParam)}` : ""}`)
      .then((r) => r.json())
      .then((d) => {
        if (d?.salespeople) {
          setSalespeople(d.salespeople);
        }
        if (d?.stores) {
          setStores(d.stores);
        }
        if (d?.referrer) {
          setReferrer(d.referrer);
        }
        if (d?.autoSelectSalespersonId) {
          setSelectedSalespersonId(d.autoSelectSalespersonId);
          const matched = d.salespeople?.find((sp: any) => sp.id === d.autoSelectSalespersonId);
          if (matched?.storeId) {
            setSelectedStoreFilter(matched.storeId);
          }
        }
      })
      .catch((err) => {
        console.error("Failed to load salespeople options:", err);
      });
  }, [refParam]);

  // Handle outside click for searchable dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Sync billing address if checked
  useEffect(() => {
    if (sameAsSiteAddress) {
      setBillingAddress(siteAddress);
    }
  }, [sameAsSiteAddress, siteAddress]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Mandatory salesperson validation
    if (!selectedSalespersonId) {
      setError("Please select your salesperson from the list.");
      return;
    }

    // Required fields validation
    if (!name.trim()) {
      setError("Please enter your Full Name.");
      return;
    }

    if (!phone.trim()) {
      setError("Please enter your Mobile Number.");
      return;
    }

    const clean = cleanIndianMobile(phone);
    if (!isValidIndianMobile(clean)) {
      setError("Please enter a valid 10-digit Indian Mobile Number (e.g. 9845012345).");
      return;
    }

    if (email && email.trim() && !isValidEmail(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    try {
      setLoading(true);

      const res = await fetch("/api/public/visitor-form", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          salespersonId: selectedSalespersonId,
          name: name.trim(),
          phone: clean,
          alternatePhone: alternatePhone.trim() || null,
          email: email.trim() || null,
          siteAddress: siteAddress.trim() || null,
          billingAddress: billingAddress.trim() || null,
          architect: architect.trim() || null,
          kitchenVendor: kitchenVendor.trim() || null,
          builderProject: builderProject.trim() || null,
          purchaseTimeline,
          preferredContact,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Submission failed. Please check your entries.");
      }

      setSubmittedData(data);
    } catch (err: any) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyReference = () => {
    if (submittedData?.visitorId) {
      navigator.clipboard.writeText(submittedData.visitorId);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2500);
    }
  };

  // SUCCESS SCREEN
  if (submittedData) {
    return (
      <div className="w-full max-w-xl mx-auto bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-elevated p-8 sm:p-10 flex flex-col items-center text-center relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-primary via-surface-tint to-emerald-500" />

        <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mb-5 shadow-sm">
          <CheckCircle2 className="w-9 h-9" />
        </div>

        <span className="font-mono text-[11px] uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 mb-3 font-semibold">
          Registration Confirmed
        </span>

        <h2 className="font-headline text-2xl sm:text-3xl font-semibold text-on-surface tracking-tight mb-2">
          Thank you, {submittedData.customerName}!
        </h2>

        <p className="text-xs sm:text-sm text-on-surface-variant max-w-md leading-relaxed mb-6 font-sans">
          Welcome to <strong className="text-on-surface">Haritha Enterprises</strong>. Your visitor registration has been successfully received.
        </p>

        {/* Reference ID Badge */}
        <div className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-5 mb-6 flex flex-col items-center">
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-1">
            Visitor Reference Number
          </span>
          <div className="font-mono text-2xl sm:text-3xl font-bold text-primary tracking-wider my-1">
            {submittedData.visitorId}
          </div>
          <button
            onClick={handleCopyReference}
            className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-bright text-xs font-mono text-on-surface border border-outline-variant transition-colors"
          >
            {copiedRef ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700 font-semibold">Copied to Clipboard</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-500" />
                <span>Copy Reference Number</span>
              </>
            )}
          </button>
        </div>

        {/* Store & Next Steps Notice */}
        <div className="w-full text-left bg-surface-container-lowest border border-outline-variant/80 rounded-xl p-4 text-xs text-on-surface-variant flex flex-col gap-2">
          <div className="flex items-center gap-2 text-on-surface font-medium">
            <Store className="w-4 h-4 text-primary" />
            <span>Store Branch: {submittedData.storeName || "Haritha Enterprises Showroom"}</span>
          </div>
          {submittedData.assignedSalespersonName && (
            <div className="flex items-center gap-2 text-slate-600">
              <User className="w-4 h-4 text-secondary" />
              <span>Assigned Consultant: {submittedData.assignedSalespersonName}</span>
            </div>
          )}
          <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-100 leading-relaxed font-sans">
            Our appliance specialist will review your project requirements and share tailored recommendations and quotations. Feel free to present this reference number upon your store visit.
          </p>
        </div>
      </div>
    );
  }

  // Filter salespeople dynamically based on search query and optional store filter
  const filteredSalespeople = salespeople.filter((sp) => {
    if (selectedStoreFilter && sp.storeId !== selectedStoreFilter) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      return (
        sp.name.toLowerCase().includes(q) ||
        sp.storeName.toLowerCase().includes(q) ||
        sp.displayText.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const selectedSalesperson = salespeople.find((s) => s.id === selectedSalespersonId);

  // VISITOR FORM
  return (
    <div className="w-full max-w-2xl mx-auto flex flex-col">
      {/* Brand Header */}
      <div className="flex flex-col items-center text-center mb-6">
        <div className="w-14 h-14 rounded-2xl bg-primary text-white flex items-center justify-center font-headline text-2xl font-bold shadow-md mb-3 border border-surface-tint">
          H
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-surface-container-low rounded-full mb-2 border border-outline-variant text-on-surface-variant font-mono text-[11px] uppercase tracking-wider">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>Haritha Enterprises • Premium Appliances</span>
        </div>
        <h1 className="font-headline text-2xl sm:text-3xl font-semibold text-on-surface tracking-tight">
          Customer Visitor Form
        </h1>
        <p className="text-xs sm:text-sm text-on-surface-variant mt-1.5 max-w-md leading-relaxed font-sans">
          Please fill out your project and contact details below to help us tailor the perfect home appliance solutions.
        </p>

        {/* Personalized Welcome Banner if referred */}
        {referrer && (
          <div className="mt-4 px-4 py-2 rounded-xl bg-blue-50/80 border border-blue-200 text-blue-900 text-xs flex items-center gap-2 font-sans">
            <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              Welcome! You were invited by <strong>{referrer.name}</strong>
              {referrer.storeName ? ` (${referrer.storeName} Branch)` : ""}.
            </span>
          </div>
        )}
      </div>

      {/* Main Form Card */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-elevated p-6 sm:p-10 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-surface-tint to-primary-container" />

        {error && (
          <div className="mb-6 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span className="font-sans">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-8">
          {/* MANDATORY SALESPERSON SELECTION AT THE TOP */}
          <div className="bg-surface-container-low/80 border border-outline-variant rounded-2xl p-5 sm:p-6 flex flex-col gap-4 relative">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-primary text-white font-mono text-xs flex items-center justify-center font-bold">
                  ★
                </span>
                <h2 className="font-headline font-semibold text-base sm:text-lg text-on-surface">
                  Showroom Sales Consultant
                </h2>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-rose-600 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200 font-semibold">
                Mandatory
              </span>
            </div>

            <p className="text-xs text-on-surface-variant font-sans -mt-1">
              Select your assigned consultant assisting you today. Your customer requirements and follow-ups will be directly assigned to them.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {/* Optional Store / Branch Filter */}
              <div className="flex flex-col gap-1.5 sm:col-span-1">
                <label className="text-xs font-medium text-on-surface flex items-center gap-1.5">
                  <Store className="w-3.5 h-3.5 text-primary" />
                  <span>Store Branch (Optional)</span>
                </label>
                <select
                  value={selectedStoreFilter}
                  onChange={(e) => {
                    const newStore = e.target.value;
                    setSelectedStoreFilter(newStore);
                    // If currently selected salesperson is not in this store, clear selection
                    if (newStore && selectedSalesperson && selectedSalesperson.storeId !== newStore) {
                      setSelectedSalespersonId("");
                    }
                  }}
                  className="w-full px-3 py-2.5 bg-surface-container-lowest text-on-surface font-sans text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle cursor-pointer"
                >
                  <option value="">All Branches</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <span className="text-[10px] font-mono text-slate-400">
                  Filters salesperson list
                </span>
              </div>

              {/* Mandatory Searchable Salesperson Dropdown */}
              <div className="flex flex-col gap-1.5 sm:col-span-2 relative" ref={dropdownRef}>
                <label className="text-xs font-medium text-on-surface flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-primary" />
                    <span>
                      Select Your Salesperson <span className="text-rose-500">*</span>
                    </span>
                  </span>
                  {selectedSalesperson && (
                    <span className="text-[10px] font-mono font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      ✓ Selected
                    </span>
                  )}
                </label>

                {/* Combobox Search Trigger Input */}
                <div className="relative flex items-center">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    type="text"
                    value={
                      isDropdownOpen
                        ? searchQuery
                        : selectedSalesperson
                        ? `${selectedSalesperson.name} — ${selectedSalesperson.storeName}`
                        : searchQuery
                    }
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      if (!isDropdownOpen) setIsDropdownOpen(true);
                      if (selectedSalespersonId) {
                        setSelectedSalespersonId("");
                      }
                    }}
                    onFocus={() => {
                      setIsDropdownOpen(true);
                      if (selectedSalesperson && !searchQuery) {
                        setSearchQuery("");
                      }
                    }}
                    placeholder={
                      selectedSalesperson
                        ? `${selectedSalesperson.name} — ${selectedSalesperson.storeName}`
                        : "Search by salesperson name or branch..."
                    }
                    className={`w-full pl-10 pr-16 py-2.5 bg-surface-container-lowest text-on-surface font-sans text-xs sm:text-sm rounded-lg border ${
                      !selectedSalespersonId && error
                        ? "border-rose-400 ring-1 ring-rose-300"
                        : "border-outline-crisp"
                    } focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors`}
                  />

                  {/* Right Action Icons (Clear / Toggle) */}
                  <div className="absolute right-2.5 flex items-center gap-1">
                    {selectedSalespersonId ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedSalespersonId("");
                          setSearchQuery("");
                          setIsDropdownOpen(true);
                        }}
                        className="p-1 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                        title="Clear selection"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setIsDropdownOpen((prev) => !prev)}
                      className="p-1 rounded text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${
                          isDropdownOpen ? "rotate-180 text-primary" : ""
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Dropdown Options List */}
                {isDropdownOpen && (
                  <div className="absolute top-[102%] left-0 right-0 z-30 bg-white border border-outline-variant rounded-xl shadow-2xl max-h-60 overflow-y-auto divide-y divide-slate-100 animate-in fade-in zoom-in-95 duration-150">
                    {filteredSalespeople.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-500 font-sans">
                        No active salesperson found matching "{searchQuery}".
                        {selectedStoreFilter && (
                          <div className="mt-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedStoreFilter("")}
                              className="text-primary hover:underline text-[11px] font-medium"
                            >
                              Clear store filter to see all branches
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      filteredSalespeople.map((sp) => {
                        const isSelected = selectedSalespersonId === sp.id;
                        return (
                          <div
                            key={sp.id}
                            onClick={() => {
                              setSelectedSalespersonId(sp.id);
                              setSearchQuery("");
                              setIsDropdownOpen(false);
                              setError("");
                              if (!selectedStoreFilter) {
                                setSelectedStoreFilter(sp.storeId);
                              }
                            }}
                            className={`p-3 flex items-center justify-between cursor-pointer transition-colors ${
                              isSelected
                                ? "bg-primary/5 text-primary"
                                : "hover:bg-slate-50 text-on-surface"
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                                  isSelected
                                    ? "bg-primary text-white"
                                    : "bg-surface-container text-slate-700"
                                }`}
                              >
                                {sp.name.charAt(0)}
                              </div>
                              <div className="flex flex-col">
                                <span className="font-medium text-xs sm:text-sm text-on-surface font-sans">
                                  {sp.name} — <strong className="text-primary font-semibold">{sp.storeName}</strong>
                                </span>
                                {sp.storeAddress && (
                                  <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                                    <MapPin className="w-2.5 h-2.5 shrink-0" />
                                    <span>{sp.storeAddress}</span>
                                  </span>
                                )}
                              </div>
                            </div>
                            {isSelected && (
                              <div className="flex items-center text-emerald-600 font-mono text-xs font-semibold shrink-0">
                                <Check className="w-4 h-4 mr-1" />
                                <span>Selected</span>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                <span className="text-[10px] text-slate-400 font-mono">
                  {selectedSalesperson
                    ? `Assigned: ${selectedSalesperson.name} (${selectedSalesperson.storeName} Branch)`
                    : "Please search and click your sales representative"}
                </span>
              </div>
            </div>
          </div>

          {/* SECTION A: Customer Details */}
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant mb-5">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-primary text-white font-mono text-xs flex items-center justify-center font-bold">
                  A
                </span>
                <h2 className="font-headline font-semibold text-base sm:text-lg text-on-surface">
                  Customer & Project Details
                </h2>
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                Date: {visitDate}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Full Name */}
              <div className="sm:col-span-2 flex flex-col gap-1.5">
                <label className="text-xs font-medium text-on-surface flex items-center justify-between">
                  <span>
                    Customer Full Name <span className="text-rose-500">*</span>
                  </span>
                </label>
                <div className="relative flex items-center">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Suresh Menon"
                    className="w-full pl-10 pr-4 py-2.5 bg-surface-container-low text-on-surface font-sans text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors"
                  />
                </div>
              </div>

              {/* Mobile Number */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-on-surface flex items-center justify-between">
                  <span>
                    Mobile Number <span className="text-rose-500">*</span>
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">10 Digits</span>
                </label>
                <div className="relative flex items-center">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                    placeholder="9876543210"
                    className="w-full pl-10 pr-4 py-2.5 bg-surface-container-low text-on-surface font-mono text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors"
                  />
                </div>
              </div>

              {/* Alternate Number */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-on-surface">
                  Alternate Phone (Optional)
                </label>
                <div className="relative flex items-center">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    type="tel"
                    maxLength={10}
                    value={alternatePhone}
                    onChange={(e) => setAlternatePhone(e.target.value.replace(/\D/g, ""))}
                    placeholder="9845011111"
                    className="w-full pl-10 pr-4 py-2.5 bg-surface-container-low text-on-surface font-mono text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors"
                  />
                </div>
              </div>

              {/* Email ID */}
              <div className="sm:col-span-2 flex flex-col gap-1.5">
                <label className="text-xs font-medium text-on-surface">
                  Email ID (Optional)
                </label>
                <div className="relative flex items-center">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="customer@example.com"
                    className="w-full pl-10 pr-4 py-2.5 bg-surface-container-low text-on-surface font-sans text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors"
                  />
                </div>
              </div>

              {/* Site Address */}
              <div className="sm:col-span-2 flex flex-col gap-1.5">
                <label className="text-xs font-medium text-on-surface">
                  Site / Project Installation Address
                </label>
                <div className="relative flex items-start">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
                  <textarea
                    rows={2}
                    value={siteAddress}
                    onChange={(e) => setSiteAddress(e.target.value)}
                    placeholder="Apartment/Villa number, Building name, Street, Area, Bengaluru..."
                    className="w-full pl-10 pr-4 py-2.5 bg-surface-container-low text-on-surface font-sans text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors"
                  />
                </div>
              </div>

              {/* Same as Site Address Checkbox */}
              <div className="sm:col-span-2 flex items-center gap-2 pt-1 pb-1">
                <input
                  type="checkbox"
                  id="sameAddress"
                  checked={sameAsSiteAddress}
                  onChange={(e) => setSameAsSiteAddress(e.target.checked)}
                  className="w-4 h-4 rounded border-outline bg-surface-container text-primary accent-primary cursor-pointer"
                />
                <label htmlFor="sameAddress" className="text-xs text-on-surface-variant cursor-pointer select-none">
                  Billing address is the same as site address
                </label>
              </div>

              {/* Billing Address */}
              {!sameAsSiteAddress && (
                <div className="sm:col-span-2 flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-on-surface">
                    Billing Address
                  </label>
                  <div className="relative flex items-start">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
                    <textarea
                      rows={2}
                      value={billingAddress}
                      onChange={(e) => setBillingAddress(e.target.value)}
                      placeholder="Enter billing address if different from installation site..."
                      className="w-full pl-10 pr-4 py-2.5 bg-surface-container-low text-on-surface font-sans text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors"
                    />
                  </div>
                </div>
              )}

              {/* Architect / Interior Designer */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-on-surface">
                  Architect / Interior Designer
                </label>
                <input
                  type="text"
                  value={architect}
                  onChange={(e) => setArchitect(e.target.value)}
                  placeholder="e.g. Studio Morphogenesis"
                  className="w-full px-3.5 py-2.5 bg-surface-container-low text-on-surface font-sans text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors"
                />
              </div>

              {/* Kitchen Vendor */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-on-surface">
                  Kitchen Vendor / Modular Maker
                </label>
                <input
                  type="text"
                  value={kitchenVendor}
                  onChange={(e) => setKitchenVendor(e.target.value)}
                  placeholder="e.g. Hacker / Sleek / Livspace"
                  className="w-full px-3.5 py-2.5 bg-surface-container-low text-on-surface font-sans text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors"
                />
              </div>

              {/* Builder / Project Name */}
              <div className="sm:col-span-2 flex flex-col gap-1.5">
                <label className="text-xs font-medium text-on-surface">
                  Builder / Project Name
                </label>
                <input
                  type="text"
                  value={builderProject}
                  onChange={(e) => setBuilderProject(e.target.value)}
                  placeholder="e.g. Prestige Waterford / Sobha Windfall"
                  className="w-full px-3.5 py-2.5 bg-surface-container-low text-on-surface font-sans text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors"
                />
              </div>
            </div>
          </div>

          {/* SECTION B: Purchase Timeline & Contact Preferences */}
          <div>
            <div className="flex items-center gap-2 pb-3 border-b border-outline-variant mb-5">
              <span className="w-6 h-6 rounded-full bg-primary text-white font-mono text-xs flex items-center justify-center font-bold">
                B
              </span>
              <h2 className="font-headline font-semibold text-base sm:text-lg text-on-surface">
                Purchase Timeline & Contact Preferences
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Expected Purchase Timeline Dropdown */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-on-surface flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-secondary" />
                  <span>Expected Purchase Timeline</span>
                </label>
                <select
                  value={purchaseTimeline}
                  onChange={(e) => setPurchaseTimeline(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-surface-container-low text-on-surface font-sans text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors cursor-pointer"
                >
                  <option value="Immediate">Immediate</option>
                  <option value="15 Days">15 Days</option>
                  <option value="1 Month">1 Month</option>
                  <option value="3 Months">3 Months</option>
                  <option value="Later">Later</option>
                </select>
              </div>

              {/* Preferred Mode of Contact Dropdown */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-on-surface flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-secondary" />
                  <span>Preferred Mode of Contact</span>
                </label>
                <select
                  value={preferredContact}
                  onChange={(e) => setPreferredContact(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-surface-container-low text-on-surface font-sans text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors cursor-pointer"
                >
                  <option value="Call">Call</option>
                  <option value="WhatsApp">WhatsApp</option>
                  <option value="Email">Email</option>
                </select>
              </div>
            </div>
          </div>

          {/* Privacy & Consent Notice */}
          <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant text-[11px] text-on-surface-variant flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <p className="leading-relaxed font-sans">
              By submitting this form, you consent to receive appliance consultations, technical product specifications, and quotation updates from Haritha Enterprises. Your contact information remains strictly confidential.
            </p>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-6 bg-primary hover:bg-primary-container text-white font-sans font-medium text-sm rounded-xl shadow-md flex items-center justify-center gap-2 transition-all transform active:scale-[0.99] disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <span>Submitting Details...</span>
            ) : (
              <>
                <span>Submit Visitor Details</span>
                <Send className="w-4 h-4 text-blue-200" />
              </>
            )}
          </button>
        </form>
      </div>

      {/* Footer */}
      <div className="mt-6 text-center text-slate-400 font-mono text-[11px]">
        Haritha Enterprises • Premium Brand Store CRM • Bengaluru
      </div>
    </div>
  );
}

export default function PublicVisitorFormPage() {
  return (
    <main className="min-h-screen bg-background py-8 px-4 sm:px-6 lg:px-8 flex flex-col justify-center items-center">
      <Suspense
        fallback={
          <div className="text-xs font-mono text-slate-500 animate-pulse">
            Loading visitor form...
          </div>
        }
      >
        <PublicVisitorFormContent />
      </Suspense>
    </main>
  );
}
