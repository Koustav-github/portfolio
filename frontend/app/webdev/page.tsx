"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Monitor, Server, Database, Wrench } from "lucide-react";
import Reveal, { fadeUp, stagger } from "@/components/Reveal";
import CodeBlock from "@/components/CodeBlock";
import ProjectCard from "@/components/ProjectCard";
import ParallaxPortrait from "@/components/ParallaxPortrait";
import StackCard from "@/components/StackCard";
import Signature from "@/components/Signature";

const accentVars = {
  ["--accent" as string]: "#5ea9d6",
  ["--accent-soft" as string]: "rgba(94,169,214,0.12)",
  ["--accent-line" as string]: "rgba(94,169,214,0.32)",
};

const stack = [
  { group: "Frontend", icon: Monitor, items: ["React", "Next.js", "TypeScript", "Tailwind CSS", "Framer Motion", "GSAP"] },
  { group: "Backend", icon: Server, items: ["FastAPI", "Node.js", "Express", "REST", "SQLAlchemy"] },
  { group: "Data", icon: Database, items: ["PostgreSQL", "Supabase", "Redis", "Drizzle", "Alembic"] },
  { group: "Tooling", icon: Wrench, items: ["Docker", "Vercel", "GitHub Actions", "Vitest", "pytest", "Git"] },
];

const projects = [
  { title: "Penny", description: "A personal finance app that tracks your spending and suggests saving and investing strategies for your situation.", tags: ["TypeScript", "Next.js", "Python", "FastAPI"], github: "https://github.com/Koustav-github/Penny", live: "https://penny-orpin.vercel.app", image: "/Penny.webp" },
  { title: "Trajectory 2K26", description: "Official website for Trajectory 2026, built with Next.js and TypeScript.", tags: ["Next.js", "TypeScript", "CSS"], github: "https://github.com/Koustav-github/TRAJECTORY_2k26", live: "https://trajectory-2k26-phi.vercel.app/", image: "/Trajectory.webp" },
  { title: "SnapSyntax", description: "Our team's entry at the Srijan '26 hackathon, built with React, Vite and TypeScript.", tags: ["React", "Vite", "TypeScript", "Hackathon"], github: "https://github.com/Koustav-github/Srijan26_SnapSyntax3_AITookOurJob", live: "https://srijan26-snap-syntax3-ai-took-our-j.vercel.app", image: "/Snap_syntax.webp" },
  { title: "Portfolio", description: "This site, built with Next.js, TypeScript, Tailwind and Framer Motion.", tags: ["Next.js", "TypeScript", "Tailwind", "Framer Motion"], github: "https://github.com/Koustav-github/portfolio", live: "https://koustav-manna.dev", image: "/portfolio.webp" },
];

// from Penny, docstrings left out
const code = `def to_display(amount: Optional[float], user: models.User) -> Optional[float]:
    if not amount:  # None or 0 — nothing to convert
        return amount
    base = user.base_currency or "INR"
    disp = user.currency or base
    if base == disp:
        return amount
    rate = _rate(base, disp)
    return round(amount * rate, 2) if rate is not None else amount


def to_base(amount: Optional[float], user: models.User) -> Optional[float]:
    if not amount:  # None or 0 — nothing to convert
        return amount
    base = user.base_currency or "INR"
    disp = user.currency or base
    if base == disp:
        return amount
    rate = _rate(disp, base)
    if rate is None:
        raise HTTPException(status_code=502, detail="Conversion rate unavailable. Please try again.")
    return round(amount * rate, 2)`;

export default function WebDevPage() {
  return (
    <div className="relative metal-blue" style={accentVars}>
      {/* ── Hero ──────────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b border-line">
        {/* centered parallax backdrop, a touch more visible than the video */}
        <ParallaxPortrait src="/webdev.webp" opacity={0.24} align="center" />
        <div className="relative z-10 mx-auto max-w-shell wrap-gutter pb-16 pt-32 sm:pt-40">
          <motion.div variants={stagger(0.08, 0.05)} initial="hidden" animate="show">
            <motion.div variants={fadeUp}>
              <Link href="/" className="inline-flex items-center gap-2 font-mono text-xs text-fg-faint transition-colors hover:text-fg">
                <ArrowLeft size={13} /> index
              </Link>
            </motion.div>

            <div className="mt-10 text-center">
              <motion.h1 variants={fadeUp}>
                <Signature once text="Web Development" className="text-[clamp(3.5rem,9vw,5rem)] [--underline-drop:-0.1em]" />
              </motion.h1>
              <motion.p variants={fadeUp} className="mx-auto mt-7 max-w-lg text-pretty leading-relaxed text-fg-mute">
                I build web apps end to end: Next.js and TypeScript in the browser,
                Node or FastAPI on the server, and Postgres underneath.
              </motion.p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Stack ─────────────────────────────────────────── */}
      <Reveal className="mx-auto max-w-shell wrap-gutter py-20">
        <motion.h2 variants={fadeUp} className="heading mb-10">Stack</motion.h2>
        <div className="focus-dim grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stack.map((s) => (
            <motion.div key={s.group} variants={fadeUp}>
              <StackCard title={s.group} items={s.items} color="var(--accent)" icon={s.icon} />
            </motion.div>
          ))}
        </div>
      </Reveal>

      {/* ── Code + principles ─────────────────────────────── */}
      <Reveal className="mx-auto max-w-shell wrap-gutter py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_1.15fr] lg:items-start">
          <motion.div variants={fadeUp}>
            <h2 className="heading">Reads bend, writes don&apos;t</h2>
            <p className="mt-4 max-w-md leading-relaxed text-fg-mute">
              Currency conversion in Penny. If the exchange rate service is down,
              reading a balance still works and shows the stored amount. Saving one
              stops with an error, so a wrong amount is never written.
            </p>
          </motion.div>
          <motion.div variants={fadeUp} className="min-w-0">
            <CodeBlock code={code} filename="money.py" lang="py" label="Python" source="https://github.com/Koustav-github/Penny/blob/HEAD/server/services/money.py" />
          </motion.div>
        </div>
      </Reveal>

      {/* ── Projects ──────────────────────────────────────── */}
      <Reveal className="mx-auto max-w-shell wrap-gutter py-20">
        <motion.h2 variants={fadeUp} className="heading mb-10">Projects</motion.h2>
        <div className="focus-dim grid gap-5 sm:grid-cols-2">
          {projects.map((p) => (
            <motion.div key={p.title} variants={fadeUp}>
              <ProjectCard {...p} />
            </motion.div>
          ))}
        </div>
      </Reveal>
    </div>
  );
}
