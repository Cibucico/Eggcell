import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { brand } from "@/config/brand";
import { PageHeader, Section } from "@/components/ui/primitives";
import { CONCEPTS } from "./concepts";

export const metadata: Metadata = { title: "Design concepts", robots: { index: false } };

export default function DesignsPage() {
  if (!brand.hero.image) notFound();
  return (
    <>
      <PageHeader
        eyebrow="Design concepts"
        title="Three new looks for the _home_ page"
        intro="Each concept uses the same content. Open one, scroll through, and use the arrows to compare. The Themes button changes the colours in every concept too."
      />
      <Section>
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {CONCEPTS.map((c) => (
            <li key={c.slug}>
              <Link href={`/designs/${c.slug}`} className="card-lift flex h-full flex-col rounded-brand border border-line bg-bg p-6">
                <span className="font-heading text-5xl text-primary">{c.letter}</span>
                <span className="mt-4 text-xl font-semibold">{c.name}</span>
                <span className="mt-2 flex-1 text-sm leading-relaxed text-muted">{c.note}</span>
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                  View concept <ArrowRight className="h-4 w-4" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
          <li>
            <Link href="/" className="card-lift flex h-full flex-col rounded-brand border border-dashed border-line p-6">
              <span className="font-heading text-5xl text-muted">Now</span>
              <span className="mt-4 text-xl font-semibold">Current design</span>
              <span className="mt-2 flex-1 text-sm leading-relaxed text-muted">The home page as it is today, for comparison.</span>
              <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                Open home page <ArrowRight className="h-4 w-4" aria-hidden />
              </span>
            </Link>
          </li>
        </ul>
      </Section>
    </>
  );
}
