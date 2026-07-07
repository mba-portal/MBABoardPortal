"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard, Target, Users, CalendarDays, ScrollText, Settings, Compass, IdCard, Network, GitFork,
  ChevronLeft, ChevronRight, LogOut, Sprout, Lock, FolderOpen, ClipboardList,
  LayoutGrid, X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { FlagMap } from "@/lib/flags";

const ITEMS = [
  { href: "/dashboard", label: "My Dashboard", icon: LayoutDashboard, admin: false, flag: null as string | null },
  { href: "/goals", label: "Goals", icon: Target, admin: false, flag: null },
  { href: "/meetings", label: "Meetings", icon: Users, admin: false, flag: "meetings" },
  { href: "/actions", label: "Actions", icon: ClipboardList, admin: false, flag: "action_items" },
  { href: "/documents", label: "Documents", icon: FolderOpen, admin: false, flag: "documents" },
  { href: "/calendar", label: "Calendar", icon: CalendarDays, admin: false, flag: "calendar" },
  { href: "/committees", label: "Committees", icon: Network, admin: false, flag: "committees" },
  { href: "/orgchart", label: "Org. Chart", icon: GitFork, admin: false, flag: "org_chart" },
  { href: "/mission", label: "Mission", icon: Compass, admin: false, flag: "mission_values" },
  { href: "/directory", label: "Directory", icon: IdCard, admin: false, flag: "directory" },
  { href: "/audit", label: "Audit Log", icon: ScrollText, admin: true, flag: null },
  { href: "/admin", label: "Admin", icon: Settings, admin: true, flag: null },
];

function visibleItems(isAdmin: boolean, flags: FlagMap) {
  // Admins always see flagged modules (so they can review before enabling for the board)
  return ITEMS.filter((i) => (!i.admin || isAdmin) && (!i.flag || flags[i.flag] || isAdmin));
}

export function Sidebar({ isAdmin, userName, flags }: { isAdmin: boolean; userName: string; flags: FlagMap }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const visible = visibleItems(isAdmin, flags);

  return (
    <aside
      className={cn(
        "hidden md:flex flex-col bg-navy-800 text-navy-100 min-h-full transition-all duration-200 shrink-0",
        collapsed ? "w-16" : "w-60"
      )}
    >
      <div className={cn("flex items-center gap-2 px-4 py-5", collapsed && "justify-center px-2")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <span className="shrink-0"><img src="/images/mba-seal.png" alt="MacArthur Business Alliance" className="w-9 h-9 object-contain" /></span>
        {!collapsed && <span className="font-display font-bold text-white text-sm leading-tight tracking-wide">MBA<br /><span className="text-gold-300 font-sans font-normal text-[11px] tracking-normal">Board Portal</span></span>}
      </div>
      <nav className="flex-1 px-2 space-y-1">
        {visible.map(({ href, label, icon: Icon, flag }) => {
          const active = pathname.startsWith(href);
          const previewOnly = flag && !flags[flag] && isAdmin;
          return (
            <Link key={href} href={href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active ? "bg-navy-700 text-gold-300" : "text-navy-200 hover:bg-navy-700/60 hover:text-white",
                collapsed && "justify-center px-2"
              )}
              title={previewOnly ? `${label} (hidden from members — enable in Admin → Features)` : label}
            >
              <Icon size={18} className="shrink-0" />
              {!collapsed && (
                <span className="flex items-center gap-1.5">
                  {label}
                  {previewOnly && <span className="text-[9px] bg-navy-600 text-navy-200 rounded px-1 py-0.5">off</span>}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="px-2 pb-4 space-y-1">
        {!collapsed && (
          <p className="px-3 text-[11px] text-navy-400 truncate" title={userName}>{userName}</p>
        )}
        <form action="/auth/signout" method="post">
          <button type="submit"
            className={cn("w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-navy-200 hover:bg-navy-700/60 hover:text-white", collapsed && "justify-center px-2")}>
            <LogOut size={18} className="shrink-0" />
            {!collapsed && "Sign out"}
          </button>
        </form>
        <button onClick={() => setCollapsed(!collapsed)}
          className={cn("w-full flex items-center gap-3 rounded-lg px-3 py-2 text-xs text-navy-400 hover:text-white", collapsed && "justify-center px-2")}>
          {collapsed ? <ChevronRight size={16} /> : <><ChevronLeft size={16} /> Collapse</>}
        </button>
        {!collapsed && (
          <p className="px-3 pt-2 text-[10px] text-navy-500 flex items-center gap-1">
            <Lock size={10} /> Secured by Supabase Auth + MFA
          </p>
        )}
      </div>
    </aside>
  );
}

export function BottomNav({ isAdmin, flags }: { isAdmin: boolean; flags: FlagMap }) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const visible = visibleItems(isAdmin, flags);
  const primary = visible.slice(0, 4);
  const overflow = visible.slice(4);

  return (
    <>
      {moreOpen && overflow.length > 0 && (
        <div className="md:hidden fixed inset-0 z-40" onClick={() => setMoreOpen(false)}>
          <div className="absolute inset-0 bg-navy-950/40" />
          <div className="absolute bottom-[64px] inset-x-3 bg-navy-800 border border-navy-600 rounded-2xl shadow-2xl p-2 pb-[env(safe-area-inset-bottom)]"
            onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-2 py-1">
              <p className="text-[11px] font-bold text-navy-300 uppercase tracking-wide">More</p>
              <button onClick={() => setMoreOpen(false)} aria-label="Close" className="text-navy-300 p-1"><X size={16} /></button>
            </div>
            {overflow.map(({ href, label, icon: Icon }) => {
              const active = pathname.startsWith(href);
              return (
                <Link key={href} href={href} onClick={() => setMoreOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium min-h-[48px]",
                    active ? "bg-navy-700 text-gold-300" : "text-navy-100"
                  )}>
                  <Icon size={18} /> {label}
                </Link>
              );
            })}
          </div>
        </div>
      )}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-navy-800 border-t border-navy-700 pb-[env(safe-area-inset-bottom)]">
        <div className="grid" style={{ gridTemplateColumns: `repeat(${primary.length + (overflow.length ? 1 : 0)}, 1fr)` }}>
          {primary.map(({ href, label, icon: Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <Link key={href} href={href}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 py-2.5 min-h-[56px] text-[10px] font-medium",
                  active ? "text-gold-300" : "text-navy-300"
                )}>
                <Icon size={20} />
                {label}
              </Link>
            );
          })}
          {overflow.length > 0 && (
            <button onClick={() => setMoreOpen(!moreOpen)}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 py-2.5 min-h-[56px] text-[10px] font-medium",
                moreOpen ? "text-gold-300" : "text-navy-300"
              )}>
              <LayoutGrid size={20} />
              More
            </button>
          )}
        </div>
      </nav>
    </>
  );
}
