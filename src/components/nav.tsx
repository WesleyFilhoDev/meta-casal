"use client";

import { House, Images, ListChecks, PiggyBank, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Início", Icon: House },
  { href: "/metas", label: "Metas", Icon: ListChecks },
  { href: "/financeiro", label: "Finanças", Icon: PiggyBank },
  { href: "/galeria", label: "Fotos", Icon: Images },
  { href: "/configuracoes", label: "Ajustes", Icon: Settings },
] as const;

/** Barra inferior no celular; links no cabeçalho em telas maiores. */
export function Nav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Principal"
      className="border-line fixed inset-x-0 bottom-0 z-10 border-t bg-white pb-[env(safe-area-inset-bottom)] md:static md:border-0 md:bg-transparent md:pb-0"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5 md:flex md:max-w-none md:gap-1">
        {LINKS.map(({ href, label, Icon }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={pathname === href ? "page" : undefined}
              className="text-muted hover:text-ink aria-[current=page]:text-primary-text flex min-h-14 flex-col items-center justify-center gap-1 text-xs font-medium md:min-h-11 md:rounded-lg md:px-3 md:text-base md:aria-[current=page]:bg-soft"
            >
              <Icon size={20} aria-hidden className="md:hidden" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
