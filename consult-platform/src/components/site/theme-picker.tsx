"use client";

import { Check, Palette, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { announcePanelOpen, onOtherPanelOpen } from "@/lib/floating-panels";
import { THEME_STORAGE_KEY } from "@/lib/theme";

export type PickerTheme = {
  key: string;
  name: string;
  description: string;
  vars: Record<string, string>;
  swatches: string[];
  headingFont: string;
  radius: string;
};

/** Applies a theme's colours to the whole page at once. */
function applyTheme(theme: PickerTheme) {
  const style = document.documentElement.style;
  for (const [name, value] of Object.entries(theme.vars)) style.setProperty(name, value);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme.vars["--brand-deep"]);
}

/**
 * Lets the client try each of the brand's themes on the live site. The choice
 * is remembered in this browser only; the site's real theme is set in the
 * brand settings once she has chosen.
 */
export function ThemePicker({ themes, defaultKey }: { themes: PickerTheme[]; defaultKey: string }) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(defaultKey);

  const pathname = usePathname();

  useEffect(() => onOtherPanelOpen("themes", () => setOpen(false)), []);

  // The admin area keeps the chosen theme but has no picker of its own.
  if (pathname?.startsWith("/admin")) return null;

  const toggle = () => {
    if (!open) {
      try {
        const saved = localStorage.getItem(THEME_STORAGE_KEY);
        if (saved && themes.some((t) => t.key === saved)) setCurrent(saved);
      } catch {
        // Storage may be blocked; the default stays selected.
      }
    }
    if (!open) announcePanelOpen("themes");
    setOpen(!open);
  };

  const choose = (theme: PickerTheme) => {
    applyTheme(theme);
    setCurrent(theme.key);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme.key);
    } catch {
      // Not remembered, but still applied for this visit.
    }
  };

  return (
    <div className="no-print fixed bottom-5 left-5 z-40">
      {open && (
        <div
          id="theme-panel"
          role="dialog"
          aria-label="Choose a theme"
          className="mb-3 w-[min(22rem,calc(100vw-2.5rem))] overflow-hidden rounded-2xl border border-line bg-bg shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-ink">Choose a theme</p>
              <p className="text-xs text-muted">Try each one on any page.</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close themes"
              className="rounded-full p-1.5 text-muted hover:bg-surface hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <ul className="max-h-[60vh] space-y-2 overflow-y-auto p-3">
            {themes.map((theme) => {
              const selected = theme.key === current;
              return (
                <li key={theme.key}>
                  <button
                    type="button"
                    onClick={() => choose(theme)}
                    aria-pressed={selected}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                      selected ? "border-primary bg-surface" : "border-line hover:bg-surface"
                    }`}
                  >
                    <span
                      aria-hidden
                      className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden text-lg"
                      style={{
                        background: theme.vars["--brand-deep"],
                        color: theme.vars["--brand-accent"],
                        borderRadius: `min(${theme.radius}, 0.9rem)`,
                        fontFamily: theme.headingFont,
                        fontStyle: "italic",
                      }}
                    >
                      Aa
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                        {theme.name}
                        {selected && <Check className="h-4 w-4 text-primary" aria-label="Selected" />}
                      </span>
                      <span className="mt-0.5 block text-xs leading-snug text-muted">{theme.description}</span>
                      <span aria-hidden className="mt-2 flex gap-1">
                        {theme.swatches.map((c, i) => (
                          <span key={i} className="h-3 w-5 rounded-full ring-1 ring-black/10" style={{ background: c }} />
                        ))}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls="theme-panel"
        aria-label="Themes"
        className="flex items-center gap-2 rounded-full border border-line bg-bg p-3 text-sm font-semibold text-ink shadow-lg hover:bg-surface sm:px-4"
      >
        <Palette className="h-5 w-5 text-primary sm:h-4 sm:w-4" aria-hidden />
        <span className="hidden sm:inline">Themes</span>
      </button>
    </div>
  );
}
