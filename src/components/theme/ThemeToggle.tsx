"use client";

import { Moon, Sun } from "lucide-react";

type Theme = "light" | "dark";

// Icon visibility is driven purely by the `[data-theme]` CSS selector (see globals.css),
// not React state — the no-flash script in layout.tsx sets the attribute before hydration,
// so both icons render identically on server and client and only CSS decides which shows.
function toggleTheme() {
  const root = document.documentElement;
  const next: Theme = root.dataset.theme === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  window.localStorage.setItem("sulpak-arm-theme", next);
}

export function ThemeToggle() {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Переключить тему"
      className="flex h-8 w-8 items-center justify-center rounded-md border border-hairline text-ink-secondary transition-colors hover:bg-sunken hover:text-ink"
    >
      <Sun size={16} className="theme-icon-light" />
      <Moon size={16} className="theme-icon-dark" />
    </button>
  );
}
