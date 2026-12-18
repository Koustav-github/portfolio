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
  { group: "Frontend", icon: Monitor, items: ["React", "Next.js", "TypeScript", "Tailwind CSS", "Framer Motion", "Zustand"] },
  { group: "Backend", icon: Server, items: ["Node.js", "Express", "FastAPI", "REST", "GraphQL", "WebSockets"] },
  { group: "Data", icon: Database, items: ["PostgreSQL", "MongoDB", "Redis", "Prisma", "Supabase"] },
  { group: "Tooling", icon: Wrench, items: ["Docker", "Vercel", "CI/CD", "Jest", "Vitest", "Git"] },
];

const projects = [
  { title: "Penny", description: "A personal finance app that tracks your spending and suggests saving and investing strategies for your situation.", tags: ["TypeScript", "Next.js", "Python", "FastAPI"], github: "https://github.com/Koustav-github/Penny", live: "https://penny-orpin.vercel.app", image: "/Penny.webp" },
  { title: "Trajectory 2K26", description: "Official website for Trajectory 2026, built with Next.js and TypeScript.", tags: ["Next.js", "TypeScript", "CSS"], github: "https://github.com/Koustav-github/TRAJECTORY_2k26", live: "https://trajectory-2k26-phi.vercel.app/", image: "/Trajectory.webp" },
  { title: "SnapSyntax", description: "Our team's entry at the Srijan '26 hackathon, built in Next.js and TypeScript.", tags: ["Next.js", "TypeScript", "Hackathon"], github: "https://github.com/Koustav-github/Srijan26_SnapSyntax3_AITookOurJob", live: "https://srijan26-snap-syntax3-ai-took-our-j.vercel.app", image: "/Snap_syntax.webp" },
  { title: "Portfolio", description: "This site, built with Next.js, TypeScript, Tailwind and Framer Motion.", tags: ["Next.js", "TypeScript", "Tailwind", "Framer Motion"], github: "https://github.com/Koustav-github/portfolio", live: "https://koustav-manna.dev", image: "/portfolio.webp" },
];

const code = `// Next.js Server Action with Prisma
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function createProject(formData: FormData) {
  "use server";

  const title = formData.get("title") as string;
  const description = formData.get("description") as string;

  const project = await prisma.project.create({
    data: { title, description, createdAt: new Date() },
  });

  revalidatePath("/projects");
  return { success: true, id: project.id };
}`;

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
                <Signature text="Web Development" className="text-[clamp(3.5rem,9vw,5rem)] [--underline-drop:-0.1em]" />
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
            <h2 className="heading">How I write code</h2>
            <p className="mt-4 max-w-md leading-relaxed text-fg-mute">
              A server action from a Next.js app. It reads the submitted form,
              writes the row with Prisma, and refreshes the page that lists it, so
              the mutation needs no separate API route.
            </p>
          </motion.div>
          <motion.div variants={fadeUp} className="min-w-0">
            <CodeBlock code={code} filename="actions.ts" lang="ts" label="TypeScript" />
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
