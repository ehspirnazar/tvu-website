"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { NAV_LINKS } from "@/content/site";
import { toFa } from "@/lib/utils/persian";
import { cn } from "@/lib/utils/cn";

export function NavLinks({ onNavigate, orientation = "row" }: { onNavigate?: () => void; orientation?: "row" | "column" }) {
  const pathname = usePathname();
  return (
    <ul className={cn("flex", orientation === "column" ? "flex-col" : "items-center gap-0.5")}>
      {NAV_LINKS.map((l, i) => {
        const active = l.href === "/" ? pathname === "/" : !l.href.includes("#") && pathname.startsWith(l.href);
        return (
          <li key={l.href} className={cn(orientation === "column" && "border-b border-line last:border-b-0")}>
            <Link
              href={l.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative block rounded-md font-semibold transition-colors",
                orientation === "row"
                  ? "px-2.5 py-2 text-[0.92rem] text-soft hover:bg-sunken hover:text-ink aria-[current=page]:text-ink"
                  : "flex items-center justify-between gap-4 py-4 text-xl font-extrabold text-ink hover:text-teal",
                orientation === "row" &&
                  active &&
                  "text-ink after:absolute after:inset-x-2.5 after:-bottom-3 after:h-0.5 after:rounded-full after:bg-amber",
              )}
            >
              {orientation === "column" ? (
                <>
                  <span className="flex items-baseline gap-3.5">
                    <span className="text-xs font-bold text-amber-ink" aria-hidden="true">
                      {toFa(i + 1).padStart(2, "۰")}
                    </span>
                    <span>{l.label}</span>
                  </span>
                  <ChevronLeft
                    className="size-5 shrink-0 text-soft transition-transform group-hover:-translate-x-1 group-hover:text-teal"
                    aria-hidden="true"
                  />
                </>
              ) : (
                l.label
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
