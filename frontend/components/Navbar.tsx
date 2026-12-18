"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import FlipText from "./FlipText";
import { CV, EMAIL } from "@/lib/site";

const links = [
  { href: "/", label: "Index", color: "var(--fg-faint)" },
  { href: "/ai-ml", label: "AI/ML", color: "var(--ai)" },
  { href: "/webdev", label: "WebDev", color: "var(--web)" },
  { href: "/others", label: "Others", color: "var(--chain)" },
];

const actions = [
  { href: CV, label: "CV", target: "_blank" },
  { href: `mailto:${EMAIL}`, label: "Email", target: undefined },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="mx-auto max-w-shell wrap-gutter pt-3 sm:pt-4">
        <nav
          className={clsx(
            "flex h-14 items-center justify-between rounded-full border pl-4 pr-2.5 transition-all duration-300",
            "border-line bg-bg/80 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.75)] backdrop-blur-xl"
            
          )}
        >
          <Link href="/" className="group flex items-center gap-2.5" aria-label="Home">
            <Image
              src="/avatar-face.webp"
              alt=""
              width={28}
              height={28}
              priority
              className="h-7 w-7 rounded-[5px] border border-line-strong transition-colors group-hover:border-fg"
            />
            <span className="font-mono text-[13px] text-fg-mute transition-colors group-hover:text-fg">
              Koustav<span className="text-fg-faint"> Manna</span>
            </span>
          </Link>

          {/* desktop */}
          <ul className="hidden items-center gap-1 md:flex">
            {links.map((l) => {
              const active = isActive(l.href);
              return (
                <li key={l.href} className="relative">
                  {active && (
                    <motion.span
                      layoutId="nav-jumper"
                      aria-hidden
                      className="absolute inset-0 rounded-xl"
                      style={{
                        background: `color-mix(in srgb, ${l.color} 16%, transparent)`,
                        boxShadow: `inset 0 -2px 0 ${l.color}`,
                      }}
                      transition={{ type: "spring", stiffness: 380, damping: 32, mass: 0.7 }}
                    />
                  )}
                  <Link
                    href={l.href}
                    className={clsx(
                      "group relative z-10 flex items-center rounded-xl px-3.5 py-2 font-mono text-[13px] transition-colors",
                      active ? "text-fg" : "text-fg-faint hover:text-fg-mute"
                    )}
                  >
                    <FlipText label={l.label} light={l.color} />
                  </Link>
                </li>
              );
            })}
            <li aria-hidden className="mx-2 h-5 w-px bg-line-strong" />
            {actions.map((a) => (
              <li key={a.label}>
                <a
                  href={a.href}
                  target={a.target}
                  className="flex items-center rounded-xl px-3.5 py-2 font-mono text-[13px] text-fg-mute transition-colors hover:text-fg"
                >
                  <FlipText label={a.label} />
                </a>
              </li>
            ))}
          </ul>

          <button
            onClick={() => setOpen((v) => !v)}
            className="grid h-9 w-9 place-items-center rounded-xl border border-line text-fg-mute transition-colors hover:text-fg md:hidden"
            aria-label="Toggle menu"
            aria-expanded={open}
          >
            {open ? <X size={16} /> : <Menu size={16} />}
          </button>
        </nav>

        {/* mobile panel */}
        <div
          className={clsx(
            "mt-2 overflow-hidden rounded-2xl border bg-bg/90 backdrop-blur-xl transition-[max-height,opacity] duration-300 md:hidden",
            open ? "max-h-96 border-line opacity-100" : "max-h-0 border-transparent opacity-0"
          )}
        >
          <ul className="px-3 py-2">
            {links.map((l) => {
              const active = isActive(l.href);
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className={clsx(
                      "flex items-center rounded-xl px-3 py-3 font-mono text-sm transition-colors",
                      active ? "bg-surface text-fg" : "text-fg-mute hover:text-fg"
                    )}
                  >
                    <FlipText label={l.label} light={l.color} />
                  </Link>
                </li>
              );
            })}
            {actions.map((a) => (
              <li key={a.label}>
                <a
                  href={a.href}
                  target={a.target}
                  className="flex items-center rounded-xl px-3 py-3 font-mono text-sm text-fg-mute transition-colors hover:text-fg"
                >
                  {a.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </header>
  );
}
