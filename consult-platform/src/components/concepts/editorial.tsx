import { ArrowRight, ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { brand } from "@/config/brand";
import { Accent } from "@/components/ui/primitives";
import { conceptData, dayAndMonth } from "./shared";

/** Concept A: a women's business magazine. White space, big serif type, rules and numbers. */
export async function EditorialHome() {
  const { areas, sessions, image } = await conceptData();
  return (
    <div className="bg-bg text-ink">
      {/* Masthead line */}
      <div className="container-page mt-6 flex items-center justify-between border-y border-ink py-2 text-[0.7rem] font-semibold uppercase tracking-[0.2em]">
        <span>Issue 01</span>
        <span className="hidden sm:inline">{brand.hero.eyebrow}</span>
        <span>South Africa</span>
      </div>

      {/* Cover */}
      <section className="container-page grid gap-10 pb-16 pt-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:pt-14">
        <div className="flex flex-col">
          <h1 className="font-heading text-[3.4rem] font-medium leading-[0.95] tracking-tight sm:text-7xl lg:text-[6.2rem]">
            <Accent text={brand.hero.headline} />
          </h1>
          <div className="mt-10 grid gap-6 border-t border-ink/20 pt-6 sm:grid-cols-[auto_1fr]">
            <span aria-hidden className="font-heading hidden text-5xl italic leading-none text-primary sm:block">“</span>
            <p className="text-lg leading-relaxed text-muted">{brand.hero.subheadline}</p>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <Link href="/toolkit" className="inline-flex items-center gap-2 border-b-2 border-ink pb-1 font-semibold hover:border-primary hover:text-primary">
              Read the toolkit <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link href="/book" className="inline-flex items-center gap-2 border-b-2 border-ink/20 pb-1 font-semibold hover:border-primary hover:text-primary">
              Book a consultation
            </Link>
          </div>
        </div>
        <figure>
          <Image
            src={image.src}
            alt={image.alt}
            width={image.width}
            height={image.height}
            priority
            sizes="(min-width: 1024px) 34rem, 100vw"
            className="aspect-[4/5] w-full object-cover"
          />
          <figcaption className="mt-3 flex justify-between text-xs uppercase tracking-[0.18em] text-muted">
            <span>On the cover</span>
            <span>Rise · Build · Lead</span>
          </figcaption>
        </figure>
      </section>

      {/* In this issue: the toolkit */}
      <section className="container-page border-t-4 border-ink py-14">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-heading text-3xl font-medium sm:text-4xl">In this issue</h2>
          <Link href="/toolkit" className="text-sm font-semibold text-primary">
            The full toolkit →
          </Link>
        </div>
        <ol className="mt-10 grid gap-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-ink/15">
          {areas.map((area, i) => (
            <li key={area.slug} className="md:px-8 md:first:pl-0 md:last:pr-0">
              <Link href={`/toolkit/${area.slug}`} className="group block">
                <span className="font-heading text-7xl font-light leading-none text-primary">0{i + 1}</span>
                <h3 className="font-heading mt-5 text-3xl font-medium group-hover:text-primary">{area.label}</h3>
                <p className="mt-3 leading-relaxed text-muted">{area.description}</p>
                <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em]">
                  {area.count > 0 ? `${area.count} ${area.count === 1 ? "guide" : "guides"}` : "Coming soon"}
                </p>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      {/* Pull quote */}
      <section className="bg-surface">
        <div className="container-page py-20 text-center">
          <p className="mx-auto max-w-4xl font-heading text-3xl italic leading-snug sm:text-5xl">
            “{brand.about.paragraphs[0]}”
          </p>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-muted">{brand.name}</p>
        </div>
      </section>

      {/* Why we exist */}
      {brand.problem && (
        <section className="container-page grid gap-10 py-16 lg:grid-cols-[1fr_2fr]">
          <h2 className="font-heading text-4xl font-medium sm:text-5xl">
            <Accent text={brand.problem.headline} />
          </h2>
          <div>
            <ol className="space-y-6">
              {brand.problem.points.map((point, i) => (
                <li key={point} className="grid grid-cols-[3rem_1fr] gap-4 border-b border-ink/15 pb-6 text-lg leading-relaxed">
                  <span className="font-heading text-2xl text-primary">{i + 1}.</span>
                  {point}
                </li>
              ))}
            </ol>
            <p className="mt-8 font-heading text-2xl leading-snug">{brand.problem.answer}</p>
          </div>
        </section>
      )}

      {/* Diary: upcoming sessions */}
      <section className="container-page border-t-4 border-ink py-14">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-heading text-3xl font-medium sm:text-4xl">The diary</h2>
          <Link href="/meeting-room" prefetch={false} className="text-sm font-semibold text-primary">
            Meeting room →
          </Link>
        </div>
        <ul className="mt-8 divide-y divide-ink/15 border-y border-ink/15">
          {sessions.map((s) => {
            const d = dayAndMonth(s.starts_at);
            return (
              <li key={s.id}>
                <Link href={`/live/${s.slug}`} className="group grid grid-cols-[4.5rem_1fr_auto] items-center gap-5 py-6">
                  <span className="text-center">
                    <span className="font-heading block text-4xl leading-none">{d.day}</span>
                    <span className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">{d.month}</span>
                  </span>
                  <span>
                    <span className="font-heading block text-2xl group-hover:text-primary">{s.title}</span>
                    <span className="text-sm text-muted">
                      {d.weekday}, {d.time} · Online
                    </span>
                  </span>
                  <ArrowUpRight className="h-5 w-5 text-muted group-hover:text-primary" aria-hidden />
                </Link>
              </li>
            );
          })}
          {sessions.length === 0 && <li className="py-6 text-muted">New webinars are announced here.</li>}
        </ul>
      </section>

      {/* Closing */}
      <section className="bg-deep text-deep-fg">
        <div className="container-page flex flex-col items-start justify-between gap-8 py-16 md:flex-row md:items-end">
          <h2 className="font-heading max-w-2xl text-4xl font-medium leading-tight sm:text-5xl">
            From where you are, to where you want to <em>be</em>.
          </h2>
          <Link href="/register" prefetch={false} className="inline-flex items-center gap-2 border-b-2 border-accent pb-1 text-lg font-semibold text-accent">
            Join the network <ArrowRight className="h-5 w-5" aria-hidden />
          </Link>
        </div>
      </section>
    </div>
  );
}
