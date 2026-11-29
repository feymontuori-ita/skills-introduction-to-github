"use client";
import { usePathname } from "next/navigation";

// Phase 1 tabs. "Reset" joins when the coach ships (step 3).
const TABS = [
  { href: "/", label: "Today" },
  { href: "/library", label: "Library" },
];

export function TabBar() {
  const path = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-ivory/95 backdrop-blur"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex max-w-md">
        {TABS.map((t) => {
          const active = path === t.href;
          return (
            <li key={t.href} className="flex-1">
              {/* Plain links: they keep working offline through the service worker. */}
              <a
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-16 items-center justify-center text-sm uppercase tracking-[0.2em] ${
                  active ? "text-brand" : "text-muted"
                }`}
              >
                {t.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
