import { Award, BookOpen, CalendarDays, ExternalLink, GraduationCap, Landmark, Lock, Mail, MessageCircle, Video } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { brand } from "@/config/brand";
import { ButtonLink } from "@/components/ui/button";
import { Badge, EmptyState } from "@/components/ui/primitives";
import { signOut } from "@/lib/actions/auth";
import { isApprovedMember, requireProfile } from "@/lib/auth";
import { VerificationPanel } from "@/components/site/verification-panel";
import {
  getMyBookings,
  getMyCertificates,
  getMyCourses,
  getMyLiveSessions,
} from "@/lib/data/member";
import type { BookingStatus } from "@/lib/types";
import { formatDate, formatMoney, formatSessionTime } from "@/lib/utils";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

export default function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  return (
    <div className="container-page py-12">
      <Suspense fallback={<p className="text-muted">Loading your account…</p>}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [profile, query] = await Promise.all([requireProfile("/dashboard"), searchParams]);
  const { training, booking, meetingRoom } = brand.features;
  const [courses, live, bookings, certificates] = await Promise.all([
    training ? getMyCourses() : [],
    training || meetingRoom ? getMyLiveSessions() : [],
    booking ? getMyBookings() : [],
    training ? getMyCertificates() : [],
  ]);
  const firstName = profile.full_name.split(/\s+/)[0] || "there";

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-8">
        <div>
          <p className="eyebrow">My account</p>
          <h1 className="mt-2 text-4xl font-semibold">Welcome, {firstName}</h1>
          <p className="mt-1 text-sm text-muted">{profile.email}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {profile.role === "admin" && (
            <ButtonLink href="/admin" size="sm" prefetch={false}>
              Admin area
            </ButtonLink>
          )}
          <ButtonLink href="/dashboard/profile" variant="outline" size="sm">
            Edit my details
          </ButtonLink>
          <form action={signOut}>
            <button
              type="submit"
              className="h-9 rounded-brand px-3.5 text-sm font-semibold text-muted hover:bg-surface hover:text-ink"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>

      {brand.features.membersArea && query.locked === "1" && !isApprovedMember(profile) && (
        <div role="status" className="mt-8 flex gap-4 rounded-brand border border-line bg-bg p-5">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
          <p>
            <span className="font-semibold">That page is for approved members.</span>{" "}
            <span className="text-muted">It opens as soon as your membership is approved.</span>
          </p>
        </div>
      )}

      <VerificationPanel profile={profile} submitted={query.verification === "submitted"} />

      {brand.features.membersArea && isApprovedMember(profile) && <MemberHub />}

      {training && (
        <Panel id="courses" icon={<GraduationCap className="h-5 w-5" aria-hidden />} title="My courses">
          {courses.length === 0 ? (
            <EmptyState
              title="You have not enrolled in a course yet"
              text="Browse the catalogue and start with a free lesson."
              action={<ButtonLink href="/training">Browse courses</ButtonLink>}
            />
          ) : (
            <ul className="grid gap-4 md:grid-cols-2">
              {courses.map((course) => {
                const percent =
                  course.total_lessons === 0
                    ? 0
                    : Math.min(100, Math.round((course.completed_lessons / course.total_lessons) * 100));
                return (
                  <li key={course.course_id} className="rounded-brand border border-line bg-bg p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-lg font-semibold leading-snug">{course.title}</h3>
                      {course.status === "completed" && <Badge tone="success">Completed</Badge>}
                    </div>
                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-line" aria-hidden>
                      <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
                    </div>
                    <p className="mt-2 text-xs text-muted">
                      {course.completed_lessons} of {course.total_lessons} lessons · {percent}%
                    </p>
                    <div className="mt-4">
                      <ButtonLink href={`/learn/${course.slug}`} size="sm" prefetch={false}>
                        {percent === 0 ? "Start" : percent === 100 ? "Review" : "Continue"}
                      </ButtonLink>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      )}

      {(training || meetingRoom) && (
        <Panel id="live" icon={<Video className="h-5 w-5" aria-hidden />} title={meetingRoom ? "My webinars" : "My live sessions"}>
          {live.length === 0 ? (
            <EmptyState
              title="You are not registered for any live sessions"
              text="Join a live online session with our team."
              action={<ButtonLink href="/live">See upcoming sessions</ButtonLink>}
            />
          ) : (
            <ul className="space-y-3">
              {live.map((session) => (
                <li
                  key={session.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-brand border border-line bg-bg p-5"
                >
                  <div>
                    <Link href={`/live/${session.slug}`} className="text-lg font-semibold hover:text-primary">
                      {session.title}
                    </Link>
                    <p className="mt-1 text-sm text-muted">{formatSessionTime(session.starts_at)}</p>
                    {session.passcode && (
                      <p className="mt-1 text-sm text-muted">
                        Passcode: <span className="font-mono text-ink">{session.passcode}</span>
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {meetingRoom && !session.join_url ? (
                      <a
                        href={`/meeting-room/${session.slug}`}
                        className="inline-flex h-9 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-fg hover:bg-deep"
                      >
                        <Video className="h-4 w-4" aria-hidden />
                        Enter the room
                      </a>
                    ) : session.join_url ? (
                      <a
                        href={session.join_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-2 rounded-brand bg-primary px-3.5 text-sm font-semibold text-primary-fg hover:bg-deep"
                      >
                        Join on {session.platform}
                        <ExternalLink className="h-4 w-4" aria-hidden />
                      </a>
                    ) : (
                      <Badge>Joining link will appear here</Badge>
                    )}
                    {session.recording_url && (
                      <a
                        href={session.recording_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center rounded-brand border border-line px-3.5 text-sm font-semibold hover:border-primary"
                      >
                        Watch recording
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}

      {booking && (
        <Panel id="bookings" icon={<CalendarDays className="h-5 w-5" aria-hidden />} title="My consultations">
          {bookings.length === 0 ? (
            <EmptyState
              title="No consultations booked"
              text="Request a free 30-minute conversation with one of our consultants."
              action={<ButtonLink href="/book">Book a consultation</ButtonLink>}
            />
          ) : (
            <ul className="space-y-3">
              {bookings.map((b) => (
                <li
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-brand border border-line bg-bg p-5"
                >
                  <div>
                    <p className="font-semibold">
                      {formatDate(b.preferred_date)} at {b.preferred_time}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      {b.service?.title ?? "General consultation"} ·{" "}
                      {b.mode === "online" ? "Online" : "In person"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <BookingBadge status={b.status} />
                    {brand.features.payments && b.deposit_cents > 0 &&
                      (b.deposit_paid_at ? (
                        <Badge tone="success">Deposit paid</Badge>
                      ) : (
                        b.status !== "cancelled" && (
                          <ButtonLink href={`/checkout/booking/${b.id}`} size="sm" prefetch={false}>
                            Pay {formatMoney(b.deposit_cents)} deposit
                          </ButtonLink>
                        )
                      ))}
                    {b.status === "confirmed" && b.meeting_link && (
                      <a
                        href={b.meeting_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-2 rounded-brand bg-primary px-3.5 text-sm font-semibold text-primary-fg hover:bg-deep"
                      >
                        Join meeting
                        <ExternalLink className="h-4 w-4" aria-hidden />
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}

      {training && (
        <Panel id="certificates" icon={<Award className="h-5 w-5" aria-hidden />} title="My certificates">
          {certificates.length === 0 ? (
            <EmptyState
              title="No certificates yet"
              text="Complete every lesson in a course to earn a certificate of completion."
            />
          ) : (
            <ul className="grid gap-4 md:grid-cols-2">
              {certificates.map((c) => (
                <li key={c.serial} className="rounded-brand border border-line bg-bg p-5">
                  <h3 className="text-lg font-semibold leading-snug">{c.course_title}</h3>
                  <p className="mt-1 text-sm text-muted">
                    Issued {formatDate(c.issued_at)} · No. {c.serial}
                  </p>
                  <div className="mt-4">
                    <ButtonLink href={`/certificates/${c.serial}`} variant="outline" size="sm" prefetch={false}>
                      View and print
                    </ButtonLink>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
    </>
  );
}

function Panel({
  id,
  icon,
  title,
  children,
}: {
  id: string;
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 pt-12">
      <h2 className="mb-5 flex items-center gap-3 text-2xl font-semibold">
        <span className="flex h-9 w-9 items-center justify-center rounded-brand bg-primary/10 text-primary">
          {icon}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function BookingBadge({ status }: { status: BookingStatus }) {
  const map = {
    requested: ["Awaiting confirmation", "accent"],
    confirmed: ["Confirmed", "success"],
    completed: ["Completed", "neutral"],
    cancelled: ["Cancelled", "danger"],
  } as const;
  const [label, tone] = map[status];
  return <Badge tone={tone}>{label}</Badge>;
}

/** The members area at a glance: one tile per feature. */
function MemberHub() {
  const f = brand.features;
  const tiles = [
    f.toolkit && { href: "/toolkit", icon: BookOpen, title: brand.toolkit?.label ?? "Business resources", text: "Guides and videos on operations, marketing and finance." },
    f.meetingRoom && { href: "/meeting-room", icon: Video, title: "Meeting room", text: "Webinars, business clinics and online meetings." },
    f.investors && { href: "/investors", icon: Landmark, title: "Investor opportunities", text: "Connect with people who back women in business." },
    f.booking && { href: "/book", icon: CalendarDays, title: "Book a consultation", text: "A one-to-one session, online or in person." },
    { href: "/contact", icon: Mail, title: "Contact us", text: "Send a longer message and we reply by email." },
  ].filter(Boolean) as { href: string; icon: typeof Video; title: string; text: string }[];

  return (
    <section aria-label="Members area" className="pt-12">
      <h2 className="mb-5 text-2xl font-semibold">Your members area</h2>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tiles.map(({ href, icon: Icon, title, text }) => (
          <li key={href}>
            <Link
              href={href}
              prefetch={false}
              className="card-lift flex h-full gap-4 rounded-brand border border-line bg-bg p-5 hover:border-primary"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span>
                <span className="block font-semibold">{title}</span>
                <span className="mt-1 block text-sm text-muted">{text}</span>
              </span>
            </Link>
          </li>
        ))}
        {f.liveChat && (
          <li className="flex gap-4 rounded-brand border border-dashed border-line p-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-fg">
              <MessageCircle className="h-5 w-5" aria-hidden />
            </span>
            <span>
              <span className="block font-semibold">Live chat</span>
              <span className="mt-1 block text-sm text-muted">
                Quick question? Tap the chat button in the corner of any page.
              </span>
            </span>
          </li>
        )}
      </ul>
    </section>
  );
}
