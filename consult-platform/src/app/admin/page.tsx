import {
  BookOpen,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  FileText,
  GraduationCap,
  Inbox,
  Landmark,
  type LucideIcon,
  MessageCircle,
  Quote,
  UserCheck,
  Users,
  UsersRound,
  Video,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { brand } from "@/config/brand";
import { Panel } from "@/components/admin/ui";
import { activeResources as resources } from "@/lib/admin/resources";
import { requireStaff } from "@/lib/auth";
import { isPayfastConfigured, payfastSandbox } from "@/lib/payfast";
import { createClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/utils";

type Overview = {
  new_enquiries: number;
  pending_bookings: number;
  new_investor_leads: number;
  members: number;
  active_enrolments: number;
  revenue_cents: number;
  revenue_30d_cents: number;
  pending_verifications: number;
  unread_chats: number;
};

export default async function AdminHome() {
  const profile = await requireStaff();
  const isAdmin = profile.role === "admin";
  const content = resources.filter((r) => r.access === "staff");

  let overview: Overview | null = null;
  if (isAdmin) {
    const supabase = await createClient();
    const { data } = await supabase.rpc("admin_overview");
    overview = data as Overview | null;
  }

  const f = brand.features;
  const todo = overview
    ? [
        ...(f.womenOnly
          ? [
              {
                label: "Members to approve",
                value: overview.pending_verifications,
                href: "/admin/users",
                icon: UserCheck,
              },
            ]
          : []),
        ...(f.liveChat
          ? [
              {
                label: "Unanswered chats",
                value: overview.unread_chats,
                href: "/admin/chat",
                icon: MessageCircle,
              },
            ]
          : []),
        {
          label: "New enquiries",
          value: overview.new_enquiries,
          href: "/admin/enquiries",
          icon: Inbox,
        },
        ...(f.booking
          ? [
              {
                label: "Consultations to confirm",
                value: overview.pending_bookings,
                href: "/admin/bookings",
                icon: CalendarDays,
              },
            ]
          : []),
        ...(f.investors
          ? [
              {
                label: "New investor interest",
                value: overview.new_investor_leads,
                href: "/admin/investors",
                icon: Landmark,
              },
            ]
          : []),
      ]
    : [];
  const waiting = todo.reduce((sum, t) => sum + t.value, 0);

  const figures = overview
    ? [
        {
          label: f.womenOnly ? "Members" : "Registered users",
          value: String(overview.members),
          href: "/admin/users",
          icon: Users,
        },
        ...(f.training
          ? [
              {
                label: "Course enrolments",
                value: String(overview.active_enrolments),
                href: "/admin/orders",
                icon: GraduationCap,
              },
            ]
          : []),
        ...(f.payments
          ? [
              {
                label: "Sales, last 30 days",
                value: formatMoney(overview.revenue_30d_cents),
                href: "/admin/orders",
                icon: Wallet,
              },
            ]
          : []),
      ]
    : [];

  const emailReady = Boolean(
    process.env.RESEND_API_KEY && process.env.EMAIL_FROM,
  );
  const setup = [
    ...(f.payments && !isPayfastConfigured
      ? [
          {
            label: "Online payments",
            text: "Not connected yet. Paid items show as unavailable.",
          },
        ]
      : []),
    ...(f.payments && isPayfastConfigured && payfastSandbox
      ? [
          {
            label: "Online payments",
            text: "In test mode. No real money is taken yet.",
          },
        ]
      : []),
    ...(!emailReady
      ? [
          {
            label: "Email alerts",
            text: "Not connected yet. New messages still appear here.",
          },
        ]
      : []),
  ];

  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Welcome back
          {profile.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}
        </h1>
        <p className="mt-2 text-muted">
          {isAdmin
            ? "Here is what is happening on your website."
            : "Manage webinars and website content."}
        </p>
      </div>

      {isAdmin && (
        <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
          <Panel className="overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <h2 className="font-semibold">Needs your attention</h2>
              {waiting > 0 && (
                <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-fg">
                  {waiting}
                </span>
              )}
            </div>
            {waiting === 0 && (
              <div className="flex items-center gap-3 border-b border-line bg-success/5 px-5 py-4 text-sm">
                <CheckCircle2
                  className="h-5 w-5 shrink-0 text-success"
                  aria-hidden
                />
                <span>
                  <span className="font-semibold text-ink">
                    You are all caught up.
                  </span>{" "}
                  <span className="text-muted">
                    New messages and sign-ups will show here.
                  </span>
                </span>
              </div>
            )}
            <ul className="divide-y divide-line">
              {todo.map(({ label, value, href, icon: Icon }) => (
                <li key={label}>
                  <Link
                    href={href}
                    prefetch={false}
                    className="group flex items-center gap-4 px-5 py-3.5 hover:bg-surface/60"
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                        value > 0
                          ? "bg-primary text-primary-fg"
                          : "bg-surface text-muted"
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <span
                      className={`flex-1 text-sm ${value > 0 ? "font-semibold text-ink" : "text-muted"}`}
                    >
                      {label}
                    </span>
                    <span
                      className={`text-sm tabular-nums ${value > 0 ? "font-semibold text-primary" : "text-muted"}`}
                    >
                      {value}
                    </span>
                    <ChevronRight
                      className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </Panel>

          <div className="space-y-5">
            {figures.map(({ label, value, href, icon: Icon }) => (
              <Link
                key={label}
                href={href}
                prefetch={false}
                className="flex items-center gap-4 rounded-brand bg-deep p-5 text-deep-fg hover:opacity-95"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-deep-fg/10 text-accent">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span>
                  <span className="font-heading block text-3xl leading-none">
                    {value}
                  </span>
                  <span className="mt-1 block text-sm text-deep-fg/70">
                    {label}
                  </span>
                </span>
              </Link>
            ))}
            {overview && f.payments && (
              <p className="text-sm text-muted">
                Total sales to date: {formatMoney(overview.revenue_cents)}
              </p>
            )}
            {setup.length > 0 && (
              <Panel className="p-5">
                <h2 className="text-sm font-semibold">Still to set up</h2>
                <ul className="mt-3 space-y-2.5 text-sm">
                  {setup.map((item) => (
                    <li key={item.label} className="flex gap-3">
                      <span
                        aria-hidden
                        className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent"
                      />
                      <span>
                        <span className="font-medium">{item.label}:</span>{" "}
                        <span className="text-muted">{item.text}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
          </div>
        </div>
      )}

      <h2 className="mb-4 mt-10 font-semibold">Edit your website</h2>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {content.map((r) => {
          const Icon = contentIcons[r.key] ?? FileText;
          return (
            <li key={r.key}>
              <Link
                href={`/admin/content/${r.key}`}
                prefetch={false}
                className="group flex items-center gap-4 rounded-brand border border-line bg-bg p-4 hover:border-primary"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-brand bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{r.label}</span>
                  <span className="block text-xs text-muted">
                    Add, edit or hide
                  </span>
                </span>
                <ChevronRight
                  className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5"
                  aria-hidden
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

const contentIcons: Record<string, LucideIcon> = {
  services: Briefcase,
  team: UsersRound,
  "case-studies": FileText,
  testimonials: Quote,
  courses: GraduationCap,
  "live-sessions": Video,
  toolkit: BookOpen,
};
