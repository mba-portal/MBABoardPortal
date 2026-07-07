import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function fmtDate(d: string | Date, opts: Intl.DateTimeFormatOptions = {}) {
  return new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...opts,
  });
}

export function fmtDateTime(d: string | Date) {
  return new Date(d).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function displayName(p: { full_name: string | null; email: string } | null | undefined) {
  if (!p) return "Unknown";
  return p.full_name?.trim() || p.email;
}

// mm/dd/yyyy:hh:mm AM/PM — required stamp format for milestone notes
export function fmtStamp(d: string | Date) {
  const dt = new Date(d);
  const pad = (n: number) => String(n).padStart(2, "0");
  let h = dt.getHours();
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${pad(dt.getMonth() + 1)}/${pad(dt.getDate())}/${dt.getFullYear()}:${pad(h)}:${pad(dt.getMinutes())} ${ampm}`;
}
