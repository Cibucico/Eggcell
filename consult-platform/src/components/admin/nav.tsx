"use client";

import {
  BookOpen,
  Briefcase,
  CalendarDays,
  ChevronDown,
  FileText,
  GraduationCap,
  Inbox,
  Landmark,
  LayoutDashboard,
  type LucideIcon,
  MessageCircle,
  Quote,
  Tag,
  Users,
  UsersRound,
  Video,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";

export type AdminNavGroup = {
  title: string;
  items: { href: string; label: string }[];
};

// Icons are chosen here, by link, because components cannot be passed from the server layout.
const icons: Record<string, LucideIcon> = {
  "/admin": LayoutDashboard,
  "/admin/enquiries": Inbox,
  "/admin/bookings": CalendarDays,
  "/admin/investors": Landmark,
  "/admin/chat": MessageCircle,
  "/admin/content/services": Briefcase,
  "/admin/content/team": UsersRound,
  "/admin/content/case-studies": FileText,
  "/admin/content/testimonials": Quote,
  "/admin/content/courses": GraduationCap,
  "/admin/content/live-sessions": Video,
  "/admin/content/toolkit": BookOpen,
  "/admin/content/discounts": Tag,
  "/admin/orders": Wallet,
  "/admin/users": Users,
};

function NavIcon({ href, className }: { href?: string; className?: string }) {
  const Icon = (href && icons[href]) || LayoutDashboard;
  return <Icon className={className} aria-hidden />;
}

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

export function AdminNav({ groups }: { groups: AdminNavGroup[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin" className="space-y-6">
      {groups.map((group) => (
        <div key={group.title}>
          <p className="px-3 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-deep-fg/45">
            {group.title}
          </p>
          <ul className="mt-2 space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    prefetch={false}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-brand px-3 py-2 text-sm transition-colors",
                      active
                        ? "bg-deep-fg font-semibold text-deep"
                        : "text-deep-fg/75 hover:bg-deep-fg/10 hover:text-deep-fg",
                    )}
                  >
                    <NavIcon href={item.href} className="h-4 w-4 shrink-0" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** Phone and tablet: a menu button showing the current page, opening the full list. */
export function AdminMobileNav({ groups }: { groups: AdminNavGroup[] }) {
  const pathname = usePathname();
  // Remembers which page the menu was opened on, so it closes after navigating.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;

  const current = groups
    .flatMap((g) => g.items)
    .find((i) => isActive(pathname, i.href));

  return (
    <div className="px-4 pb-4 lg:hidden">
      <button
        type="button"
        onClick={() => setOpenOn(open ? null : pathname)}
        aria-expanded={open}
        aria-controls="admin-mobile-nav"
        className="flex w-full items-center gap-3 rounded-brand bg-deep-fg/10 px-4 py-3 text-sm font-semibold text-deep-fg"
      >
        <NavIcon href={current?.href} className="h-4 w-4" />
        <span className="flex-1 text-left">{current?.label ?? "Menu"}</span>
        <span className="text-xs font-normal text-deep-fg/60">Menu</span>
        <ChevronDown
          className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>
      {open && (
        <div id="admin-mobile-nav" className="pt-4">
          <AdminNav groups={groups} />
        </div>
      )}
    </div>
  );
}
