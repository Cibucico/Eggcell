import type { MetadataRoute } from "next";
import { brand, siteUrl, TOOLKIT_CATEGORIES } from "@/config/brand";
import { getCaseStudies, getCourses, getServices, getToolkitArticles } from "@/lib/data/content";

/** Public pages only, and only for the features this brand has switched on. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { features } = brand;
  // With a members area only the introduction is public.
  if (features.membersArea) {
    return ["", "/about", "/contact", "/legal/privacy", "/legal/terms"].map((path) => ({ url: `${siteUrl}${path}` }));
  }
  const [services, courses, studies, articles] = await Promise.all([
    features.services ? getServices() : [],
    features.training ? getCourses() : [],
    features.caseStudies ? getCaseStudies() : [],
    features.toolkit ? getToolkitArticles() : [],
  ]);

  const paths = [
    "",
    "/about",
    "/contact",
    "/legal/privacy",
    "/legal/terms",
    ...(features.services ? ["/services"] : []),
    ...(features.booking ? ["/book"] : []),
    ...(features.training ? ["/training", "/live", "/certificates"] : []),
    ...(features.caseStudies ? ["/case-studies"] : []),
    ...(features.investors ? ["/investors"] : []),
    ...(features.meetingRoom ? ["/meeting-room"] : []),
    ...(features.toolkit ? ["/toolkit", ...TOOLKIT_CATEGORIES.map((c) => `/toolkit/${c.slug}`)] : []),
    ...services.map((s) => `/services/${s.slug}`),
    ...courses.map((c) => `/training/${c.slug}`),
    ...studies.map((c) => `/case-studies/${c.slug}`),
    ...articles.map((a) => `/toolkit/${a.category}/${a.slug}`),
  ];
  return paths.map((path) => ({ url: `${siteUrl}${path}` }));
}
