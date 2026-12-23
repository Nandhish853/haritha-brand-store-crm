"use client";

import React, { useState } from "react";
import {
  X,
  Share2,
  Copy,
  Check,
  ExternalLink,
  MessageSquare,
  Phone,
  Sparkles,
} from "lucide-react";

interface WhatsAppShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: {
    name?: string;
    username?: string;
    storeName?: string | null;
  } | null;
  prefilledPhone?: string;
  prefilledCustomerName?: string;
}

export const WhatsAppShareModal: React.FC<WhatsAppShareModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  prefilledPhone = "",
  prefilledCustomerName = "",
}) => {
  const [customerPhone, setCustomerPhone] = useState(prefilledPhone);
  const [customerName, setCustomerName] = useState(prefilledCustomerName);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);

  if (!isOpen) return null;

  // Construct origin safely in browser
  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const refCode = currentUser?.username || "";
  const formUrl = refCode ? `${origin}/visitor-form?ref=${encodeURIComponent(refCode)}` : `${origin}/visitor-form`;

  const greeting = customerName.trim() ? `Hello ${customerName.trim()}!` : "Hello!";
  const shareMessage = `${greeting} Welcome to Haritha Enterprises.

To help us understand your requirements and provide the right product recommendations, please fill out our visitor form using the link below.

${formUrl}

Thank you for choosing Haritha Enterprises.`;

  const handleOpenWhatsApp = () => {
    const cleanPhone = customerPhone.replace(/\D/g, "");
    const encodedText = encodeURIComponent(shareMessage);

    let waUrl = `https://wa.me/?text=${encodedText}`;
    if (cleanPhone.length === 10) {
      waUrl = `https://wa.me/91${cleanPhone}?text=${encodedText}`;
    } else if (cleanPhone.length > 10) {
      waUrl = `https://wa.me/${cleanPhone}?text=${encodedText}`;
    }

    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(formUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCopyMessage = () => {
    navigator.clipboard.writeText(shareMessage);
    setCopiedMessage(true);
    setTimeout(() => setCopiedMessage(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white border border-outline-variant rounded-2xl shadow-elevated w-full max-w-lg overflow-hidden flex flex-col relative">
        {/* Architectural Accent Bar */}
        <div className="h-1.5 bg-gradient-to-r from-emerald-500 via-primary to-blue-600" />

        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-outline-variant flex items-center justify-between bg-surface-container-lowest">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-headline font-semibold text-lg text-on-surface">
                Share Visitor Form on WhatsApp
              </h3>
              <p className="text-xs text-on-surface-variant font-sans">
                Haritha Enterprises • Customer Intake Link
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

        {/* Modal Body */}
        <div className="p-5 sm:p-6 flex flex-col gap-4 max-h-[80vh] overflow-y-auto font-sans">
          {/* Salesperson Tag indicator */}
          {currentUser && (
            <div className="p-3 rounded-lg bg-surface-container-low border border-outline-variant text-xs flex items-center justify-between">
              <span className="text-slate-600">Assigned Consultant:</span>
              <span className="font-semibold text-primary font-mono">
                {currentUser.name} (@{currentUser.username})
              </span>
            </div>
          )}

          {/* Optional Direct Contact Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-700">
                Customer Name (Optional)
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Ramesh"
                className="px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:bg-white focus:border-primary"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-700">
                Customer Mobile # (Optional)
              </label>
              <input
                type="tel"
                maxLength={10}
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, ""))}
                placeholder="10-digit number"
                className="px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:bg-white focus:border-primary font-mono"
              />
            </div>
          </div>

          {/* Message Preview */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-700 flex items-center justify-between">
              <span>Prepared WhatsApp Message</span>
              <button
                type="button"
                onClick={handleCopyMessage}
                className="text-primary hover:underline text-[11px] font-mono flex items-center gap-1"
              >
                {copiedMessage ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span className="text-emerald-600">Copied Message</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy Text</span>
                  </>
                )}
              </button>
            </label>
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 whitespace-pre-line font-mono text-[11px] leading-relaxed">
              {shareMessage}
            </div>
          </div>

          {/* Direct Public Link Input with Copy */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-700">
              Direct Public Visitor Link
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={formUrl}
                className="flex-1 px-3 py-2 bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-mono select-all truncate"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors shrink-0"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>
          </div>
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
            type="button"
            onClick={handleOpenWhatsApp}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium rounded-lg flex items-center gap-2 shadow-sm transition-all transform active:scale-[0.99]"
          >
            <MessageSquare className="w-4 h-4 fill-white/20" />
            <span>Open in WhatsApp</span>
            <ExternalLink className="w-3.5 h-3.5 text-emerald-200" />
          </button>
        </div>
      </div>
    </div>
  );
};
