import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, isToday, isPast, isFuture, parseISO } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? parseISO(date) : date;
  try {
    return format(d, "dd MMM yyyy");
  } catch {
    return "Invalid date";
  }
}

export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? parseISO(date) : date;
  try {
    return format(d, "dd MMM yyyy, hh:mm a");
  } catch {
    return "Invalid date";
  }
}

export function formatRelativeFollowUp(date: Date | string | null | undefined): {
  text: string;
  isOverdue: boolean;
  isDueToday: boolean;
  isUpcoming: boolean;
} {
  if (!date) {
    return { text: "No follow-up set", isOverdue: false, isDueToday: false, isUpcoming: false };
  }
  const d = typeof date === "string" ? parseISO(date) : date;
  const today = isToday(d);
  const past = isPast(d) && !today;
  const future = isFuture(d) && !today;

  if (today) {
    return { text: `Due Today (${format(d, "hh:mm a")})`, isOverdue: false, isDueToday: true, isUpcoming: false };
  } else if (past) {
    return { text: `Overdue (${format(d, "dd MMM")})`, isOverdue: true, isDueToday: false, isUpcoming: false };
  } else {
    return { text: format(d, "dd MMM yyyy"), isOverdue: false, isDueToday: false, isUpcoming: true };
  }
}

export function generateVisitorId(): string {
  const year = new Date().getFullYear();
  const randomNum = Math.floor(10000 + Math.random() * 90000);
  return `VST-${year}-${randomNum}`;
}

export const PRODUCT_CATEGORIES = [
  "Refrigerator",
  "Washing Machine",
  "Dishwasher",
  "Oven",
  "Hob",
  "Chimney",
  "Microwave",
  "Coffee Machine",
  "Built-in Oven",
  "Microwave Oven",
  "Cooktop",
  "Food Processor",
  "Other",
] as const;

export const CUSTOMER_STATUSES = [
  "New",
  "Contact Pending",
  "Interested",
  "Negotiating",
  "Follow-up Scheduled",
  "Purchased",
  "Lost",
  "No Response",
] as const;

export const CONTACT_METHODS = [
  "Phone call",
  "WhatsApp",
  "Email",
  "In-store visit",
  "Other",
] as const;

export const CONTACT_MODES = [
  "Call",
  "WhatsApp",
  "Email",
] as const;

export const BUDGET_RANGES = [
  "Under ₹25,000",
  "₹25,000 - ₹50,000",
  "₹50,000 - ₹1,00,000",
  "₹1,00,000 - ₹2,00,000",
  "Above ₹2,00,000",
] as const;

export const PURCHASE_TIMELINES = [
  "Immediate",
  "Within 15 Days",
  "Within 1 Month",
  "Within 3 Months",
  "Later",
  "Not Decided",
] as const;

export const FOLLOW_UP_STATUSES = [
  "Pending",
  "Completed",
  "Customer Not Responding",
  "Rescheduled",
] as const;

export function isValidIndianMobile(phone: string): boolean {
  if (!phone) return false;
  const cleaned = phone.replace(/[\s\-\+\(\)]/g, "");
  // Strip leading 91 or 0 if present
  let digits = cleaned;
  if (digits.startsWith("91") && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length === 11) {
    digits = digits.slice(1);
  }
  return /^[6-9]\d{9}$/.test(digits);
}

export function cleanIndianMobile(phone: string): string {
  if (!phone) return "";
  const cleaned = phone.replace(/[\s\-\+\(\)]/g, "");
  if (cleaned.startsWith("91") && cleaned.length === 12) {
    return cleaned.slice(2);
  } else if (cleaned.startsWith("0") && cleaned.length === 11) {
    return cleaned.slice(1);
  }
  return cleaned;
}

export function isValidEmail(email: string): boolean {
  if (!email || !email.trim()) return true; // optional field
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export const LOST_REASONS = [
  "Price too high / Out of budget",
  "Purchased competitor brand",
  "Desired model / feature unavailable",
  "Poor store / salesperson experience",
  "Postponed / cancelled purchase plan",
  "Location / delivery constraints",
  "Other",
] as const;

export function getStatusBadgeClass(status: string): { bg: string; text: string; border: string; dot: string } {
  switch (status) {
    case "New":
      return { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200", dot: "bg-blue-500" };
    case "Contact Pending":
      return { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200", dot: "bg-amber-500" };
    case "Interested":
      return { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200", dot: "bg-purple-500" };
    case "Negotiating":
      return { bg: "bg-cyan-50", text: "text-cyan-700", border: "border-cyan-200", dot: "bg-cyan-500" };
    case "Follow-up Scheduled":
      return { bg: "bg-orange-50", text: "text-orange-700", border: "border-orange-200", dot: "bg-orange-500" };
    case "Purchased":
      return { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", dot: "bg-emerald-500" };
    case "Lost":
      return { bg: "bg-rose-50", text: "text-rose-700", border: "border-rose-200", dot: "bg-rose-500" };
    case "No Response":
    default:
      return { bg: "bg-slate-100", text: "text-slate-700", border: "border-slate-200", dot: "bg-slate-400" };
  }
}
