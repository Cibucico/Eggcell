import { ArrowRight, ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { brand } from "@/config/brand";
import { conceptData, dayAndMonth } from "./shared";

const bands = [
  { bg: "var(--brand-palette-5)", fg: "#ffffff" },
  { bg: "var(--brand-palette-3)", fg: "#2b0618" },
  { bg: "var(--brand-palette-1)", fg: "#2b0618" },
];

/** Concept C: bold and vibrant. Full-width colour blocks, huge type, the painting large. */
export async function BoldHome() {
  const { areas, sessions, image } = await conceptData();
  const next = sessions[0];
  return (
    <div className="mt-4 overflow-hidden">
      {/* Hero: colour block + painting */}
      <section className="grid lg:min-h-[44rem] lg:grid-cols-2">
        <div className="relative flex flex-col justify-between gap-10 bg-deep p-7 text-deep-fg sm:p-12 lg:p-16">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-accent">{brand.hero.eyebrow}</p>
          <h1 className="text-[4.2rem] font-black uppercase leading-[0.85] tracking-tight sm:text-[6.5rem] lg:text-[8rem]" style={{ fontFamily: "var(--font-sans)" }}>
            Rise.
            <br />
            <span className="text-accent">Build.</span>
            <br />
            Lead.
          </h1>
          <div>
            <p className="max-w-md text-lg leading-relaxed text-deep-fg/80">{brand.hero.subheadline}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/toolkit" className="inline-flex items-center gap-2 rounded-full bg-accent px-7 py-4 font-bold uppercase tracking-wide text-accent-fg hover:brightness-105">
                Start now <ArrowRight className="h-5 w-5" aria-hidden />
              </Link>
              <Link href="/book" className="inline-flex items-center gap-2 rounded-full border-2 border-deep-fg/40 px-7 py-4 font-bold uppercase tracking-wide hover:border-accent hover:text-accent">
                Book a consultation
              </Link>
            </div>
          </div>
        </div>
        <div className="relative min-h-[26rem]">
          <Image src={image.src} alt={image.alt} fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          {next && (
            <Link
              href={`/live/${next.slug}`}
              className="absolute bottom-5 left-5 right-5 flex items-center justify-between gap-4 rounded-2xl bg-bg/95 p-4 text-ink shadow-2xl backdrop-blur sm:left-auto sm:max-w-sm"
            >
              <span>
                <span className="block text-xs font-bold uppercase tracking-wider text-primary">
                  Next live · {dayAndMonth(next.starts_at).day} {dayAndMonth(next.starts_at).month}
                </span>
                <span className="block font-bold leading-snug">{next.title}</span>
              </span>
              <ArrowUpRight className="h-6 w-6 shrink-0 text-primary" aria-hidden />
            </Link>
          )}
        </div>
      </section>

      {/* Ticker */}
      <div className="overflow-hidden bg-accent py-4 text-accent-fg" aria-hidden>
        <div className="animate-marquee flex w-max gap-8 text-2xl font-black uppercase tracking-tight">
          {Array.from({ length: 4 }).flatMap((_, k) =>
            ["Operations", "Marketing", "Finance", "Meeting room", "Women in business"].map((w) => (
              <span key={`${k}-${w}`} className="flex items-center gap-8 whitespace-nowrap">
                {w} <span>✦</span>
              </span>
            )),
          )}
        </div>
      </div>

      {/* Toolkit bands */}
      <section aria-label="Toolkit">
        {areas.map((area, i) => (
          <Link
            key={area.slug}
            href={`/toolkit/${area.slug}`}
            className="group block transition-[filter] hover:brightness-105"
            style={{ background: bands[i].bg, color: bands[i].fg }}
          >
            <div className="container-page grid items-center gap-4 py-10 sm:grid-cols-[6rem_1fr_auto] sm:py-14">
              <span className="text-6xl font-black opacity-60 sm:text-7xl">0{i + 1}</span>
              <span>
                <span className="block text-4xl font-black uppercase tracking-tight sm:text-6xl">{area.label}</span>
                <span className="mt-2 block max-w-2xl text-lg opacity-85">{area.description}</span>
              </span>
              <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-current transition-transform group-hover:translate-x-1">
                <ArrowRight className="h-7 w-7" aria-hidden />
              </span>
            </div>
          </Link>
        ))}
      </section>

      {/* Statement */}
      {brand.problem && (
        <section className="bg-ink text-bg">
          <div className="container-page grid gap-12 py-20 lg:grid-cols-2">
            <h2 className="text-5xl font-black uppercase leading-[0.9] tracking-tight sm:text-7xl" style={{ fontFamily: "var(--font-sans)" }}>
              Why we <span className="text-accent">exist</span>
            </h2>
            <div className="space-y-6">
              {brand.problem.points.map((p) => (
                <p key={p} className="border-l-4 border-accent pl-5 text-xl leading-relaxed">
                  {p}
                </p>
              ))}
              <p className="pt-4 text-2xl font-bold leading-snug text-accent">{brand.problem.answer}</p>
            </div>
          </div>
        </section>
      )}

      {/* Join */}
      <section className="bg-primary text-primary-fg">
        <Link href="/register" prefetch={false} className="group container-page flex flex-col gap-6 py-16 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-5xl font-black uppercase leading-none tracking-tight sm:text-7xl">
            Join the
            <br />
            network
          </span>
          <span className="flex h-24 w-24 items-center justify-center rounded-full bg-primary-fg text-primary transition-transform group-hover:rotate-[-20deg]">
            <ArrowRight className="h-10 w-10" aria-hidden />
          </span>
        </Link>
      </section>
    </div>
  );
}
