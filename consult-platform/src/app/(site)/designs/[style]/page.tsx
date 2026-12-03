import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BoldHome } from "@/components/concepts/bold";
import { EditorialHome } from "@/components/concepts/editorial";
import { SoftHome } from "@/components/concepts/soft";
import { brand } from "@/config/brand";
import { CONCEPTS } from "../concepts";

export const metadata: Metadata = { title: "Design concept", robots: { index: false } };

export function generateStaticParams() {
  return CONCEPTS.map((c) => ({ style: c.slug }));
}

const views = { editorial: EditorialHome, soft: SoftHome, bold: BoldHome };

export default async function ConceptPage({ params }: PageProps<"/designs/[style]">) {
  // The concepts are built around the brand's hero picture.
  if (!brand.hero.image) notFound();
  const { style } = await params;
  const index = CONCEPTS.findIndex((c) => c.slug === style);
  if (index === -1) notFound();
  const concept = CONCEPTS[index];
  const prev = CONCEPTS[(index + CONCEPTS.length - 1) % CONCEPTS.length];
  const next = CONCEPTS[(index + 1) % CONCEPTS.length];
  const View = views[concept.slug];
  return (
    <>
      <div className="container-page mt-4">
        <div className="flex items-center justify-between gap-3 rounded-full bg-ink px-2 py-2 text-sm text-bg">
          <Link href={`/designs/${prev.slug}`} aria-label={`Previous: ${prev.name}`} className="rounded-full p-2 hover:bg-bg/15">
            <ArrowLeft className="h-4 w-4" aria-hidden />
          </Link>
          <Link href="/designs" className="min-w-0 truncate text-center font-semibold">
            Concept {concept.letter} of {CONCEPTS.length}: {concept.name}
          </Link>
          <Link href={`/designs/${next.slug}`} aria-label={`Next: ${next.name}`} className="rounded-full p-2 hover:bg-bg/15">
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </div>
      <View />
    </>
  );
}
