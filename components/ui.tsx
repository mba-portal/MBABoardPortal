import * as React from "react";
import { cn } from "@/lib/utils";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "accent";
  size?: "sm" | "md" | "lg";
};

export function Button({ className, variant = "primary", size = "md", ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap",
        variant === "primary" && "bg-navy-800 text-white hover:bg-navy-700 active:bg-navy-900",
        variant === "accent" && "bg-gold-400 text-navy-900 hover:bg-gold-300 active:bg-gold-500",
        variant === "secondary" &&
          "bg-white text-navy-800 border border-navy-200 hover:bg-navy-50 active:bg-navy-100",
        variant === "ghost" && "text-navy-700 hover:bg-navy-100",
        variant === "danger" && "bg-red-600 text-white hover:bg-red-700 active:bg-red-800",
        size === "sm" && "text-xs px-3 h-8",
        size === "md" && "text-sm px-4 h-11",
        size === "lg" && "text-base px-6 h-12",
        className
      )}
      {...props}
    />
  );
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "bg-white rounded-[14px] border border-line shadow-[0_8px_24px_rgba(6,15,30,0.10)]",
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-5 pt-5 pb-3", className)} {...props} />;
}

export function CardBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-5 pb-5", className)} {...props} />;
}

export function Badge({
  className,
  tone = "navy",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  tone?: "navy" | "green" | "gold" | "amber" | "red" | "gray" | "violet";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
        tone === "navy" && "bg-navy-100 text-navy-800",
        tone === "green" && "bg-emerald-100 text-emerald-800",
        tone === "gold" && "bg-gold-100 text-gold-800",
        tone === "amber" && "bg-amber-100 text-amber-800",
        tone === "red" && "bg-red-100 text-red-700",
        tone === "gray" && "bg-gray-100 text-gray-600",
        tone === "violet" && "bg-violet-100 text-violet-700",
        className
      )}
      {...props}
    />
  );
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full h-11 rounded-lg border border-navy-200 bg-white px-3 text-sm text-navy-900 placeholder:text-navy-300 focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-gold-400",
        className
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full rounded-lg border border-navy-200 bg-white px-3 py-2 text-sm text-navy-900 placeholder:text-navy-300 focus:outline-none focus:ring-2 focus:ring-gold-400 focus:border-gold-400 min-h-[84px]",
        className
      )}
      {...props}
    />
  );
}

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "w-full h-11 rounded-lg border border-navy-200 bg-white px-3 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-gold-400",
        className
      )}
      {...props}
    />
  );
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("block text-xs font-semibold text-navy-600 mb-1.5", className)}
      {...props}
    />
  );
}

export function SectionTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn("font-display text-lg font-bold text-navy-800", className)} {...props} />;
}

export const ROCK_STATUS_META: Record<string, { label: string; tone: "green" | "amber" | "red" | "navy" }> = {
  on_track: { label: "On Track", tone: "green" },
  off_track: { label: "Off Track", tone: "red" },
  done: { label: "Done", tone: "navy" },
};

export const MILESTONE_STATUS_META: Record<string, { label: string; tone: "gray" | "amber" | "green" }> = {
  not_started: { label: "Not Started", tone: "gray" },
  in_progress: { label: "In Progress", tone: "amber" },
  done: { label: "Done", tone: "green" },
};
