"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_LINKS } from "@/content/site";
import { cn } from "@/lib/utils/cn";

export function NavLinks({ onNavigate, orientation = "row" }: { onNavigate?: () => void; orientation?: "row" | "column" }) {
  const pathname = usePathname();
  return (
    <ul className={cn("flex gap-1", orientation === "column" ? "flex-col" : "items-center")}>
      {NAV_LINKS.map((l) => {
        const active = l.href === "/" ? pathname === "/" : !l.href.includes("#") && pathname.startsWith(l.href);
        return (
          <li key={l.href}>
            <Link
              href={l.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative block rounded-lg px-3 py-2 text-[0.95rem] font-semibold transition-colors hover:bg-sunken",
                orientation === "column" && "py-3.5 text-lg",
                active && "text-teal after:absolute after:inset-x-3 after:bottom-0.5 after:h-0.5 after:rounded after:bg-amber",
              )}
            >
              {l.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
