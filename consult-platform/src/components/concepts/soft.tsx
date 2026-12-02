import { ArrowRight, BookOpen, CalendarDays, Megaphone, Settings2, Sparkles, Users, Video, Wallet } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { brand } from "@/config/brand";
import { ButtonLink } from "@/components/ui/button";
import { Accent } from "@/components/ui/primitives";
import { conceptData, dayAndMonth } from "./shared";

const areaIcon: Record<string, ReactNode> = {
  operations: <Settings2 className="h-6 w-6" aria-hidden />,
  marketing: <Megaphone className="h-6 w-6" aria-hidden />,
  finance: <Wallet className="h-6 w-6" aria-hidden />,
};
const tint = ["var(--brand-palette-1)", "var(--brand-palette-2)", "var(--brand-palette-4)", "var(--brand-palette-3)"];

/** Concept B: a soft, modern app. Rounded cards, pastel tiles, icons and chips. */
export async function SoftHome() {
  const { areas, sessions, image } = await conceptData();
  return (
    <div className="bg-surface/60 pb-16">
      <div className="container-page space-y-5 pt-6">
        {/* Welcome card */}
        <section
          className="relative overflow-hidden rounded-[2rem] p-7 sm:p-12"
          style={{ background: "linear-gradient(135deg, color-mix(in srgb, var(--brand-palette-1) 55%, white), var(--brand-bg) 70%)" }}
        >
          <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-bg/80 px-3 py-1.5 text-xs font-semibold text-primary shadow-sm">
                <Sparkles className="h-3.5 w-3.5" aria-hidden />
                {brand.hero.eyebrow}
              </span>
              <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
                <Accent text={brand.hero.headline} />
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">{brand.hero.subheadline}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <ButtonLink href="/toolkit" size="lg">
                  Start learning <ArrowRight className="h-4 w-4" aria-hidden />
                </ButtonLink>
                <ButtonLink href="/book" variant="outline" size="lg">
                  Book a consultation
                </ButtonLink>
              </div>
            </div>
            <div className="relative mx-auto w-full max-w-sm">
              <Image
                src={image.src}
                alt={image.alt}
                width={image.width}
                height={image.height}
                priority
                sizes="24rem"
                className="aspect-square w-full rounded-[2rem] object-cover shadow-xl"
              />
              <Chip className="left-3 top-4 sm:-left-4 sm:top-8">
                <BookOpen className="h-4 w-4 text-primary" aria-hidden /> Free toolkit
              </Chip>
              <Chip className="bottom-4 right-3 sm:-right-3 sm:bottom-10">
                <Video className="h-4 w-4 text-primary" aria-hidden /> Live webinars
              </Chip>
            </div>
          </div>
        </section>

        {/* Quick tiles */}
        <section aria-label="Explore" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {areas.map((area, i) => (
            <Tile
              key={area.slug}
              href={`/toolkit/${area.slug}`}
              icon={areaIcon[area.slug]}
              color={tint[i]}
              title={area.label}
              note={area.count > 0 ? `${area.count} ${area.count === 1 ? "guide" : "guides"}` : "Coming soon"}
            />
          ))}
          <Tile href="/meeting-room" icon={<Video className="h-6 w-6" aria-hidden />} color={tint[3]} title="Meeting room" note="Webinars and clinics" />
        </section>

        {/* Journey + sessions */}
        <section className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
          <div className="min-w-0 rounded-[2rem] bg-bg p-7 shadow-sm sm:p-9">
            <h2 className="text-2xl font-semibold tracking-tight">Your journey</h2>
            <p className="mt-1 text-muted">A clear structure, one step at a time.</p>
            <ol className="mt-7 space-y-4">
              {areas.map((area, i) => (
                <li key={area.slug} className="flex items-start gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl font-semibold text-white" style={{ background: tint[i] === tint[0] ? "var(--brand-palette-5)" : tint[i] }}>
                    {i + 1}
                  </span>
                  <span>
                    <span className="block font-semibold">{area.label}</span>
                    <span className="text-sm leading-relaxed text-muted">{area.description}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="min-w-0 rounded-[2rem] bg-bg p-7 shadow-sm sm:p-9">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-semibold tracking-tight">Coming up</h2>
              <Link href="/meeting-room" prefetch={false} className="text-sm font-semibold text-primary">
                See all
              </Link>
            </div>
            <ul className="mt-6 space-y-3">
              {sessions.map((s) => {
                const d = dayAndMonth(s.starts_at);
                return (
                  <li key={s.id}>
                    <Link href={`/live/${s.slug}`} className="flex items-center gap-4 rounded-2xl bg-surface/70 p-3 hover:bg-surface">
                      <span className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-bg text-primary shadow-sm">
                        <span className="text-lg font-bold leading-none">{d.day}</span>
                        <span className="text-[0.65rem] font-semibold uppercase">{d.month}</span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{s.title}</span>
                        <span className="flex items-center gap-1 text-sm text-muted">
                          <CalendarDays className="h-3.5 w-3.5" aria-hidden /> {d.time} · Online
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
              {sessions.length === 0 && <li className="text-muted">New webinars are announced here.</li>}
            </ul>
          </div>
        </section>

        {/* Values */}
        <section className="grid gap-5 md:grid-cols-3">
          {brand.about.values.map((v, i) => (
            <div key={v.title} className="rounded-[2rem] bg-bg p-7 shadow-sm">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl text-white" style={{ background: ["var(--brand-palette-3)", "var(--brand-palette-4)", "var(--brand-palette-5)"][i % 3] }}>
                {[<Sparkles key="a" className="h-5 w-5" />, <Users key="b" className="h-5 w-5" />, <BookOpen key="c" className="h-5 w-5" />][i % 3]}
              </span>
              <h3 className="mt-4 text-lg font-semibold">{v.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{v.text}</p>
            </div>
          ))}
        </section>

        {/* Join */}
        <section className="flex flex-col items-start justify-between gap-6 rounded-[2rem] bg-primary p-8 text-primary-fg sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="text-2xl font-semibold sm:text-3xl">Join women building businesses across South Africa</h2>
            <p className="mt-2 text-primary-fg/80">Free to join. Webinars, clinics and the full toolkit.</p>
          </div>
          <ButtonLink href="/register" variant="inverse" size="lg" prefetch={false}>
            Create your account
          </ButtonLink>
        </section>
      </div>
    </div>
  );
}

function Chip({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className={`absolute flex items-center gap-2 rounded-full bg-bg px-4 py-2 text-sm font-semibold shadow-lg ${className}`}>
      {children}
    </span>
  );
}

function Tile({ href, icon, color, title, note }: { href: string; icon: ReactNode; color: string; title: string; note: string }) {
  return (
    <Link href={href} prefetch={false} className="card-lift flex flex-col gap-4 rounded-[1.75rem] bg-bg p-5 shadow-sm sm:p-6">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl text-ink" style={{ background: `color-mix(in srgb, ${color} 45%, white)` }}>
        {icon}
      </span>
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="text-sm text-muted">{note}</span>
      </span>
    </Link>
  );
}
