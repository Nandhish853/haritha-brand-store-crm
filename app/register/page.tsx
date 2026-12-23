"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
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
  Send,
  Copy,
  Check,
  Store,
  ArrowRight,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  PURCHASE_TIMELINES,
  CONTACT_MODES,
  isValidIndianMobile,
  cleanIndianMobile,
  isValidEmail,
} from "@/lib/utils";

export default function VisitorRegistrationStage1Page() {
  const router = useRouter();

  // Session state if staff member is logged in
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [stores, setStores] = useState<any[]>([]);

  // Form State — Section A: Customer Details
  const todayFormatted = new Date().toISOString().split("T")[0];
  const [visitDate] = useState(todayFormatted);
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

  // Status
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submittedData, setSubmittedData] = useState<any>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  // Check if staff is logged in
  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data?.authenticated && data?.user) {
          setCurrentUser(data.user);
        }
      })
      .catch(() => {});

    fetch("/api/stores")
      .then((r) => r.json())
      .then((data) => {
        if (data?.stores) setStores(data.stores);
      })
      .catch(() => {});
  }, []);

  // Sync billing address if checkbox is toggled
  useEffect(() => {
    if (sameAsSiteAddress) {
      setBillingAddress(siteAddress);
    }
  }, [sameAsSiteAddress, siteAddress]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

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
          ref: currentUser?.username || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Submission failed. Please check your entries.");
      }

      setSubmittedData(data);
    } catch (err: any) {
      setError(err.message || "Failed to submit visitor details. Please try again.");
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

  // SUCCESS / CONFIRMATION SCREEN
  if (submittedData) {
    const isStaff = Boolean(currentUser?.role === "ADMIN" || currentUser?.role === "SALESPERSON");

    return (
      <main className="min-h-screen bg-background py-10 px-4 sm:px-6 flex flex-col justify-center items-center">
        <div className="w-full max-w-xl bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-elevated p-8 sm:p-10 flex flex-col items-center text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-primary via-surface-tint to-emerald-500" />

          <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mb-5 shadow-sm">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <span className="font-mono text-[11px] uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 mb-3 font-semibold">
            Registration Confirmed
          </span>

          <h2 className="font-headline text-2xl sm:text-3xl font-semibold text-on-surface tracking-tight mb-2">
            Visitor Details Submitted Successfully
          </h2>

          <p className="text-xs sm:text-sm text-on-surface-variant max-w-md leading-relaxed mb-6 font-sans">
            Welcome to <strong className="text-on-surface">Haritha Enterprises</strong>. Visitor intake details for <strong className="text-on-surface">{submittedData.customerName}</strong> have been recorded in the system.
          </p>

          {/* Reference ID Card */}
          <div className="w-full bg-surface-container-low border border-outline-variant rounded-xl p-5 mb-6 flex flex-col items-center">
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 mb-1">
              Unique Visitor Reference Number
            </span>
            <div className="font-mono text-2xl sm:text-3xl font-bold text-primary tracking-wider my-1">
              {submittedData.visitorId}
            </div>
            <button
              onClick={handleCopyReference}
              className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-bright text-xs font-mono text-on-surface border border-outline-variant transition-colors cursor-pointer"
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

          {/* If staff is logged in, show direct Proceed to Stage 2 button */}
          {isStaff ? (
            <div className="w-full flex flex-col gap-3 pt-2">
              <Link
                href={`/salesperson/visitors/${submittedData.visitId}`}
                className="w-full py-3.5 px-6 bg-primary hover:bg-primary-container text-white font-sans font-medium text-xs sm:text-sm rounded-xl shadow-md flex items-center justify-center gap-2 transition-all"
              >
                <span>Proceed to Stage 2: Product Requirements & Sales Follow-up</span>
                <ArrowRight className="w-4 h-4 text-blue-200" />
              </Link>

              <button
                onClick={() => {
                  setSubmittedData(null);
                  setName("");
                  setPhone("");
                  setAlternatePhone("");
                  setEmail("");
                  setSiteAddress("");
                  setBillingAddress("");
                  setArchitect("");
                  setKitchenVendor("");
                  setBuilderProject("");
                }}
                className="w-full py-2.5 px-4 bg-surface-container hover:bg-surface-bright text-on-surface font-sans text-xs rounded-xl transition-colors"
              >
                Register Another Visitor (Stage 1)
              </button>
            </div>
          ) : (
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
                Our appliance specialist will review your project requirements and share tailored recommendations and quotations. Feel free to present this reference number upon your showroom visit.
              </p>
            </div>
          )}
        </div>
      </main>
    );
  }

  // STAGE 1 VISITOR FORM
  return (
    <main className="min-h-screen bg-background py-8 px-4 sm:px-6 lg:px-8 flex flex-col justify-center items-center">
      <div className="w-full max-w-2xl mx-auto flex flex-col">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-primary text-white flex items-center justify-center font-headline text-2xl font-bold shadow-md mb-3 border border-outline-variant">
            H
          </div>
          <span className="font-mono text-[11px] uppercase tracking-wider text-primary font-semibold">
            Haritha Enterprises
          </span>
          <h1 className="font-headline text-2xl sm:text-3xl font-semibold text-on-surface tracking-tight mt-0.5">
            Visitor Registration Form
          </h1>
          <p className="text-xs sm:text-sm text-on-surface-variant font-sans max-w-md mt-1">
            Please share your personal, project, and contact preferences below.
          </p>
        </div>

        {/* Form Container */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl shadow-elevated p-6 sm:p-8">
          {error && (
            <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="font-sans">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            {/* SECTION A — Customer Details */}
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-primary text-white font-mono text-xs flex items-center justify-center font-bold">
                    A
                  </span>
                  <h2 className="font-headline font-semibold text-base sm:text-lg text-on-surface">
                    Customer Details
                  </h2>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-mono text-slate-500">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>Date: {visitDate}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Customer Name */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-on-surface flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-secondary" />
                    <span>Customer Name *</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter full name"
                    className="w-full px-3.5 py-2.5 bg-surface-container-low text-on-surface font-sans text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors"
                  />
                </div>

                {/* Mobile Number */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-on-surface flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-secondary" />
                    <span>Mobile Number *</span>
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile (e.g. 9845012345)"
                    className="w-full px-3.5 py-2.5 bg-surface-container-low text-on-surface font-mono text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors"
                  />
                </div>

                {/* Alternate Number */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-on-surface flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>Alternate Number</span>
                  </label>
                  <input
                    type="tel"
                    value={alternatePhone}
                    onChange={(e) => setAlternatePhone(e.target.value)}
                    placeholder="Secondary contact number"
                    className="w-full px-3.5 py-2.5 bg-surface-container-low text-on-surface font-mono text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors"
                  />
                </div>

                {/* Email ID */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-on-surface flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span>Email ID</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3.5 py-2.5 bg-surface-container-low text-on-surface font-sans text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors"
                  />
                </div>

                {/* Architect / Interior Designer */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-on-surface flex items-center gap-1">
                    <Building className="w-3.5 h-3.5 text-slate-400" />
                    <span>Architect / Interior Designer</span>
                  </label>
                  <input
                    type="text"
                    value={architect}
                    onChange={(e) => setArchitect(e.target.value)}
                    placeholder="Architect or designer name"
                    className="w-full px-3.5 py-2.5 bg-surface-container-low text-on-surface font-sans text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors"
                  />
                </div>

                {/* Kitchen Vendor */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-on-surface flex items-center gap-1">
                    <Building className="w-3.5 h-3.5 text-slate-400" />
                    <span>Kitchen Vendor</span>
                  </label>
                  <input
                    type="text"
                    value={kitchenVendor}
                    onChange={(e) => setKitchenVendor(e.target.value)}
                    placeholder="e.g. Sleek, Hacker, Veneta Cucine"
                    className="w-full px-3.5 py-2.5 bg-surface-container-low text-on-surface font-sans text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors"
                  />
                </div>

                {/* Builder / Project Name */}
                <div className="sm:col-span-2 flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-on-surface flex items-center gap-1">
                    <Building className="w-3.5 h-3.5 text-slate-400" />
                    <span>Builder / Project Name</span>
                  </label>
                  <input
                    type="text"
                    value={builderProject}
                    onChange={(e) => setBuilderProject(e.target.value)}
                    placeholder="e.g. Prestige Lakeside Habitat, Villa #42"
                    className="w-full px-3.5 py-2.5 bg-surface-container-low text-on-surface font-sans text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors"
                  />
                </div>

                {/* Site Address */}
                <div className="sm:col-span-2 flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-on-surface flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-secondary" />
                    <span>Site Address</span>
                  </label>
                  <textarea
                    rows={2}
                    value={siteAddress}
                    onChange={(e) => setSiteAddress(e.target.value)}
                    placeholder="Enter project / installation site address..."
                    className="w-full px-3.5 py-2.5 bg-surface-container-low text-on-surface font-sans text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors leading-relaxed"
                  />
                </div>

                {/* Billing Address with Checkbox */}
                <div className="sm:col-span-2 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-on-surface flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>Billing Address</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer text-xs text-primary font-medium">
                      <input
                        type="checkbox"
                        checked={sameAsSiteAddress}
                        onChange={(e) => setSameAsSiteAddress(e.target.checked)}
                        className="rounded border-slate-300 text-primary focus:ring-primary w-3.5 h-3.5"
                      />
                      <span>Same as Site Address</span>
                    </label>
                  </div>
                  <textarea
                    rows={2}
                    value={billingAddress}
                    onChange={(e) => setBillingAddress(e.target.value)}
                    disabled={sameAsSiteAddress}
                    placeholder="Enter billing address for invoice..."
                    className="w-full px-3.5 py-2.5 bg-surface-container-low text-on-surface font-sans text-xs sm:text-sm rounded-lg border border-outline-crisp focus:outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary shadow-subtle transition-colors leading-relaxed disabled:opacity-60"
                  />
                </div>
              </div>
            </div>

            {/* SECTION B — Purchase Timeline & Contact Preferences */}
            <div className="space-y-4 pt-4 border-t border-outline-variant">
              <div className="flex items-center gap-2 pb-2">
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

            {/* Privacy notice */}
            <div className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant text-[11px] text-on-surface-variant flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <p className="leading-relaxed font-sans">
                By submitting this form, you consent to receive appliance consultations, technical product specifications, and quotation updates from Haritha Enterprises. Your contact information remains strictly confidential.
              </p>
            </div>

            {/* At the bottom: ONLY Submit Visitor Details button */}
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
          Haritha Enterprises • Brand Store Visitor Management • Bengaluru
        </div>
      </div>
    </main>
  );
}
