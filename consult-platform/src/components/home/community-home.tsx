import { ArrowRight, LogIn } from "lucide-react";
import Image from "next/image";
import { Suspense } from "react";
import { brand } from "@/config/brand";
import { EnquiryForm } from "@/components/forms/lead-forms";
import { ButtonLink } from "@/components/ui/button";
import { Accent, Eyebrow, Section, SectionHeading } from "@/components/ui/primitives";
import { getServices } from "@/lib/data/content";

/**
 * Public home page for community brands with a hero picture (iNkqubo).
 *
 * It only introduces the organisation: About Us, Vision and Mission, Why we
 * exist, a way to sign in, and a contact form. Business resources, the meeting room,
 * investors, chat and the other tools open once a member is signed in and
 * approved (client feedback, December 2026).
 *
 * The About Us, mission, vision and purpose text is the client's own, word
 * for word, from the brand preset. Do not edit it here.
 */
export async function CommunityHome() {
  // The picture is optional: the client is sourcing an original painting.
  const image = brand.hero.image;
  const { about, problem } = brand;
  const services = await getServices();

  return (
    <>
      {/* ---------------------------------------------------------------- Hero */}
      {/* Deep plum ground, so the painting's dark background melts into the page. */}
      <section className="grain relative -mt-[4.75rem] overflow-hidden bg-deep pt-[4.75rem] text-deep-fg">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="glow -left-48 top-24 h-[30rem] w-[30rem] opacity-35" style={{ background: "var(--brand-palette-5)" }} />
          <div className="glow -right-48 top-64 h-[32rem] w-[32rem] opacity-30" style={{ background: "var(--brand-palette-3)" }} />
        </div>
        <div className="container-page relative flex flex-col items-center pb-20 pt-14 text-center sm:pt-20">
          <Eyebrow className="animate-rise">{brand.hero.eyebrow}</Eyebrow>
          <h1
            className="animate-rise mt-5 max-w-3xl text-5xl font-medium leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl"
            style={{ animationDelay: "80ms" }}
          >
            <Accent text={brand.hero.headline} />
          </h1>

          {image && (
          <div className="animate-rise relative mt-10 w-full max-w-[22rem] sm:max-w-[28rem]" style={{ animationDelay: "160ms" }}>
            <Image
              src={image.src}
              alt={image.alt}
              width={image.width}
              height={image.height}
              priority
              sizes="(min-width: 640px) 28rem, 22rem"
              className="aspect-square w-full rounded-brand object-cover shadow-2xl shadow-black/40"
            />
          </div>
          )}

          <p className="animate-rise mt-10 max-w-2xl text-lg leading-relaxed text-deep-fg/80" style={{ animationDelay: "240ms" }}>
            {brand.hero.subheadline}
          </p>
          <SignInButtons className="animate-rise mt-8 justify-center" delay="300ms" />
        </div>
      </section>

      {/* --------------------------------------------------------------- About */}
      <Section tone="surface" id="about">
        <div className="mx-auto max-w-3xl text-center">
          <Eyebrow>About Us</Eyebrow>
          <h2 className="mt-6 text-3xl font-medium leading-tight tracking-tight sm:text-[2.6rem]">
            <Accent text={about.headline} />
          </h2>
          {about.paragraphs.map((p) => (
            <p key={p} className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-muted">
              {p}
            </p>
          ))}
        </div>
      </Section>

      {/* ------------------------------------------------- Vision and Mission */}
      <Section id="vision-mission">
        <div className="mx-auto max-w-2xl text-center">
          <Eyebrow>Our Vision and Mission</Eyebrow>
        </div>
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {about.values.map((value, i) => (
            <li key={value.title} className="rounded-brand border border-line bg-bg p-7">
              <span aria-hidden className="block h-1.5 w-12 rounded-full" style={{ background: `var(--brand-palette-${(i % 5) + 2})` }} />
              <h3 className="mt-6 text-2xl font-medium tracking-tight">{value.title}</h3>
              <p className="mt-3 leading-relaxed text-muted">{value.text}</p>
            </li>
          ))}
        </ul>
        {about.audience && (
          <div className="mx-auto mt-16 max-w-3xl text-center">
            <Eyebrow>{about.audience.title}</Eyebrow>
            <p className="font-heading mt-5 text-2xl leading-snug sm:text-3xl">{about.audience.text}</p>
          </div>
        )}
      </Section>

      {/* -------------------------------------------------------- Why we exist */}
      {problem && (
        <Section tone="deep" pattern id="why-we-exist">
          <div className="relative grid gap-12 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="text-4xl font-medium leading-tight tracking-tight sm:text-5xl">
                <Accent text={problem.headline} />
              </h2>
              <ul className="mt-8 space-y-5">
                {problem.points.map((point) => (
                  <li key={point} className="flex gap-4 text-lg leading-relaxed text-deep-fg/85">
                    <span aria-hidden className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-accent" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-brand border border-deep-fg/15 bg-deep-fg/[0.06] p-8 backdrop-blur sm:p-10">
              <p className="font-heading text-2xl leading-snug sm:text-3xl">{problem.answer}</p>
            </div>
          </div>
        </Section>
      )}

      {/* -------------------------------------------------------------- Log in */}
      <Section id="join">
        <div className="mx-auto max-w-2xl text-center">
          <Eyebrow>Members</Eyebrow>
          <h2 className="mt-6 text-3xl font-medium leading-tight tracking-tight sm:text-[2.6rem]">
            <Accent text="Ready to _grow_ with us?" />
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-muted">
            Log in, or join as a member. Once your membership is approved you can use our business resources,
            the meeting room, investor opportunities and live chat.
          </p>
          <SignInButtons className="mt-8 justify-center" light />
        </div>
      </Section>

      {/* ------------------------------------------------------------- Contact */}
      <Section tone="surface" id="contact">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <SectionHeading
              eyebrow="Contact us"
              title="Tell us where you _are_, and where you want to be"
              intro="Send us a message and we will reply within one business day."
            />
            <p className="mt-6 text-sm text-muted">
              Email: <span className="select-all font-medium text-ink">{brand.contact.email}</span>
            </p>
          </div>
          <div className="rounded-brand border border-line bg-bg p-6 sm:p-8">
            <Suspense fallback={<p className="text-sm text-muted">Loading form…</p>}>
              <EnquiryForm services={services.map(({ id, slug, title }) => ({ id, slug, title }))} />
            </Suspense>
          </div>
        </div>
      </Section>
    </>
  );
}

function SignInButtons({ className = "", delay, light = false }: { className?: string; delay?: string; light?: boolean }) {
  return (
    <div className={`flex flex-wrap gap-3 ${className}`} style={delay ? { animationDelay: delay } : undefined}>
      <ButtonLink href="/login" variant={light ? "primary" : "accent"} size="lg" prefetch={false}>
        <LogIn className="h-4 w-4" aria-hidden />
        Log in
      </ButtonLink>
      <ButtonLink href="/register" variant={light ? "outline" : "inverse"} size="lg" prefetch={false}>
        Become a member
        <ArrowRight className="h-4 w-4" aria-hidden />
      </ButtonLink>
    </div>
  );
}
