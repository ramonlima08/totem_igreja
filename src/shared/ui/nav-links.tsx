"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavLinkItem = { href: string; label: string };
/** Link ou título de seção do menu. */
export type NavItem = NavLinkItem | { heading: string };

const isLink = (item: NavItem): item is NavLinkItem => "href" in item;

export function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  // Só o item mais específico fica ativo (/admin/senha não acende também /admin).
  const activeHref = items
    .filter(isLink)
    .map((item) => item.href)
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];

  return (
    <nav className="flex flex-wrap gap-1 lg:flex-col">
      {items.map((item) => {
        if (!isLink(item)) {
          return (
            <p key={`h:${item.heading}`} className="basis-full px-4 pt-3 pb-1 text-[0.7rem] font-bold tracking-widest text-brand-200/80 uppercase">
              {item.heading}
            </p>
          );
        }
        const active = item.href === activeHref;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition duration-200 ease-soft ${
              active ? "bg-white/15 text-white" : "text-brand-100 hover:bg-white/10 hover:text-white"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
