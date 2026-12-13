"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { Boxes, CalendarClock, FileUp, Database, Users, ScrollText, ShieldCheck } from "lucide-react";

const MAIN = [
  { href: "/", label: "Applications", icon: Boxes },
  { href: "/renewals", label: "Renewals", icon: CalendarClock },
];
const ADMIN = [
  { href: "/admin/import", label: "Import & export", icon: FileUp },
  { href: "/admin/data", label: "Data management", icon: Database },
  { href: "/admin/users", label: "Users & roles", icon: Users },
  { href: "/admin/audit", label: "Audit log", icon: ScrollText },
];

export function Sidebar({ appName, isAdmin }: { appName: string; isAdmin: boolean }) {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" || path.startsWith("/applications") : path.startsWith(href));
  const item = (n: (typeof MAIN)[number]) => (
    <Link
      key={n.href}
      href={n.href}
      className={clsx(
        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
        active(n.href) ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/5 hover:text-white",
      )}
    >
      <n.icon className="size-4.5" />
      {n.label}
    </Link>
  );
  return (
    <aside className="hidden w-64 shrink-0 flex-col bg-slate-900 lg:flex">
      <div className="flex h-16 items-center gap-2.5 px-5">
        <div className="flex size-8 items-center justify-center rounded-lg bg-indigo-500 text-white">
          <ShieldCheck className="size-5" />
        </div>
        <div className="leading-tight">
          <div className="text-sm font-semibold text-white">{appName}</div>
          <div className="text-xs text-slate-400">Enterprise Services</div>
        </div>
      </div>
      <nav className="flex-1 space-y-6 px-3 py-4">
        <div className="space-y-1">{MAIN.map(item)}</div>
        {isAdmin && (
          <div>
            <div className="px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Administration</div>
            <div className="space-y-1">{ADMIN.map(item)}</div>
          </div>
        )}
      </nav>
    </aside>
  );
}

export function MobileNav({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const links = isAdmin ? [...MAIN, ...ADMIN] : MAIN;
  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 lg:hidden">
      {links.map((n) => (
        <Link key={n.href} href={n.href} className={clsx("whitespace-nowrap rounded-md px-3 py-1.5 text-sm", path === n.href ? "bg-slate-900 text-white" : "text-slate-600")}>
          {n.label}
        </Link>
      ))}
    </nav>
  );
}
