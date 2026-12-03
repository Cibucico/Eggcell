import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { brand } from "@/config/brand";
import {
  AdminMobileNav,
  AdminNav,
  type AdminNavGroup,
} from "@/components/admin/nav";
import { Logo } from "@/components/site/logo";
import { activeResources as resources } from "@/lib/admin/resources";
import { signOut } from "@/lib/actions/auth";
import { requireStaff } from "@/lib/auth";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense
      fallback={<p className="p-8 text-muted">Loading the admin area…</p>}
    >
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

async function AdminShell({ children }: { children: React.ReactNode }) {
  const profile = await requireStaff();
  const isAdmin = profile.role === "admin";

  const content = resources
    .filter((r) => r.access === "staff")
    .map((r) => ({ href: `/admin/content/${r.key}`, label: r.label }));
  const groups: AdminNavGroup[] = [
    { title: "Overview", items: [{ href: "/admin", label: "Dashboard" }] },
    ...(isAdmin
      ? [
          {
            title: "Leads",
            items: [
              { href: "/admin/enquiries", label: "Enquiries" },
              ...(brand.features.booking
                ? [{ href: "/admin/bookings", label: "Consultations" }]
                : []),
              ...(brand.features.investors
                ? [{ href: "/admin/investors", label: "Investor interest" }]
                : []),
              ...(brand.features.liveChat
                ? [{ href: "/admin/chat", label: "Chat" }]
                : []),
            ],
          },
        ]
      : []),
    { title: "Content", items: content },
    ...(isAdmin
      ? [
          {
            title: "Business",
            items: [
              ...(brand.features.payments
                ? [
                    { href: "/admin/orders", label: "Payments" },
                    {
                      href: "/admin/content/discounts",
                      label: "Discount codes",
                    },
                  ]
                : []),
              {
                href: "/admin/users",
                label: brand.features.womenOnly ? "Members" : "Users",
              },
            ],
          },
        ]
      : []),
  ];

  const name = profile.full_name || profile.email;

  return (
    <div data-admin className="flex min-h-screen flex-1 flex-col lg:flex-row">
      <aside className="bg-deep text-deep-fg lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col">
        <div className="flex items-center justify-between gap-3 px-4 py-4 lg:px-5 lg:py-6">
          <Logo inverse />
          <span className="rounded-full bg-deep-fg/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-deep-fg/80">
            Admin
          </span>
        </div>
        <AdminMobileNav groups={groups} />
        <div className="hidden flex-1 overflow-y-auto px-3 pb-6 lg:block">
          <AdminNav groups={groups} />
        </div>
        <div className="hidden border-t border-deep-fg/10 p-4 lg:block">
          <p className="truncate text-sm font-semibold">{name}</p>
          <p className="text-xs capitalize text-deep-fg/60">{profile.role}</p>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-line bg-bg px-4 py-3 sm:px-8">
          <p className="hidden min-w-0 truncate text-sm text-muted sm:block">
            {brand.name}
          </p>
          <div className="ml-auto flex shrink-0 items-center gap-2 text-sm">
            <Link
              href="/"
              className="rounded-full px-3 py-1.5 text-muted hover:bg-surface hover:text-ink"
            >
              View website
            </Link>
            <form action={signOut}>
              <button
                type="submit"
                className="rounded-full border border-line px-3 py-1.5 font-medium text-ink hover:bg-surface"
              >
                Sign out
              </button>
            </form>
          </div>
        </header>
        <main
          id="main"
          className="flex-1 bg-surface/50 px-4 py-6 sm:px-8 sm:py-8"
        >
          <div className="mx-auto max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
