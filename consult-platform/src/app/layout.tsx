import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Fraunces, Geist } from "next/font/google";
import { Suspense } from "react";
import { activeThemeKey, brand, siteUrl, themeVars } from "@/config/brand";
import { ThemePicker, type PickerTheme } from "@/components/site/theme-picker";
import { isSupabaseConfigured } from "@/lib/env";
import { THEME_STORAGE_KEY } from "@/lib/theme";
import "./globals.css";

const sans = Geist({ variable: "--font-sans", subsets: ["latin"] });
const serif = Fraunces({
  variable: "--font-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["SOFT", "opsz"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${brand.name} | ${brand.tagline}`,
    template: `%s | ${brand.name}`,
  },
  description: brand.description,
  applicationName: brand.name,
  ...(brand.icons
    ? {
        icons: {
          icon: [{ url: brand.icons.s48, sizes: "48x48", type: "image/png" }, { url: brand.icons.s192, sizes: "192x192", type: "image/png" }],
          apple: [{ url: brand.icons.s180, sizes: "180x180" }],
        },
      }
    : {}),
  ...(isSupabaseConfigured ? {} : { robots: { index: false, follow: false } }),
  appleWebApp: { capable: true, title: brand.name.split(" ")[0], statusBarStyle: "default" },
  openGraph: {
    type: "website",
    siteName: brand.name,
    locale: "en_ZA",
    title: brand.name,
    description: brand.description,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: brand.theme.deep,
};

/**
 * The theme picker is for choosing a look: it shows on the prototype, or on a
 * live site with NEXT_PUBLIC_THEME_PICKER=1.
 */
const showThemePicker =
  (brand.themeOptions?.length ?? 0) > 1 &&
  (!isSupabaseConfigured || process.env.NEXT_PUBLIC_THEME_PICKER === "1");

const pickerThemes: PickerTheme[] = showThemePicker
  ? brand.themeOptions!.map((option) => ({
      key: option.key,
      name: option.name,
      description: option.description,
      vars: themeVars(option.theme) as Record<string, string>,
      swatches: [option.theme.deep, option.theme.primary, option.theme.accent, option.theme.surface],
      headingFont:
        option.theme.headingFont === "serif" ? "var(--font-serif), Georgia, serif" : "var(--font-sans), system-ui, sans-serif",
      radius: option.theme.radius,
    }))
  : [];

/** Applies a theme chosen in the picker before the page paints, so it never flashes. */
const themeScript = showThemePicker
  ? `try{var t=${JSON.stringify(Object.fromEntries(pickerThemes.map((t) => [t.key, t.vars])))}[localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})];if(t){var s=document.documentElement.style;for(var k in t)s.setProperty(k,t[k]);}}catch(e){}`
  : "";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-ZA"
      className={`${sans.variable} ${serif.variable} h-full antialiased`}
      style={themeVars()}
      // The theme script may change the colours before React loads.
      suppressHydrationWarning={showThemePicker}
    >
      {showThemePicker && (
        <head>
          <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        </head>
      )}
      <body className="flex min-h-full flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-brand focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-fg"
        >
          Skip to content
        </a>
        {children}
        {showThemePicker && <ThemePicker themes={pickerThemes} defaultKey={activeThemeKey ?? pickerThemes[0].key} />}
        {/* Visitor counts (Vercel Web Analytics): no cookies, no personal data. */}
        <Suspense fallback={null}>
          <Analytics />
        </Suspense>
      </body>
    </html>
  );
}
