"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Mail, Linkedin, GitPullRequest, Star, Github, Briefcase } from "lucide-react";
import Reveal, { fadeUp, stagger } from "@/components/Reveal";
import FlipText from "@/components/FlipText";
import StackCard from "@/components/StackCard";
import ParallaxPortrait from "@/components/ParallaxPortrait";
import WorkspaceBackdrop from "@/components/WorkspaceBackdrop";
import EnquiryForm from "@/components/EnquiryForm";

function XIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.746l7.73-8.835L1.254 2.25H8.08l4.259 5.632L18.244 2.25Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
    </svg>
  );
}

/* ── Data ─────────────────────────────────────────────────── */
const disciplines = [
  {
    idx: "01",
    href: "/webdev",
    name: "Web Development",
    accent: "var(--web)",
    blurb: "Full-stack applications with Next.js, TypeScript, and Node — from the interface down to the database.",
    stack: ["Next.js", "React", "TypeScript", "Node", "Postgres"],
  },
  {
    idx: "02",
    href: "/ai-ml",
    name: "AI / ML",
    accent: "var(--ai)",
    blurb: "Machine learning and deep learning end to end — training neural nets, fine-tuning transformers, RAG and agents.",
    stack: ["PyTorch", "Deep Learning", "LLMs", "RAG", "Hugging Face"],
  },
  {
    idx: "03",
    href: "/others",
    name: "Others",
    accent: "var(--chain)",
    blurb: "The infrastructure corners — scalable system design, low-latency / HFT systems, and the MLOps that carries models to production.",
    stack: ["System Design", "HFT", "C++", "MLOps", "Distributed"],
  },
];

const stackGroups = [
  { label: "WebDev", color: "var(--web)", items: ["Next.js", "React", "TypeScript", "Node", "FastAPI", "Tailwind", "PostgreSQL", "Prisma"] },
  { label: "AI / ML", color: "var(--ai)", items: ["PyTorch", "TensorFlow", "scikit-learn", "Hugging Face", "LangChain", "LangGraph", "RAG", "pandas"] },
  { label: "Others", color: "var(--chain)", items: ["C++", "MLflow", "Kubernetes", "System Design", "Kafka", "Redis", "gRPC", "Docker"] },
];

const internship = {
  company: "mastyf.ai",
  what: "Security gateway for AI agents' MCP tool calls",
  role: "AI/ML Intern",
  period: "Oct 2026 — Mar 2027",
  prs: "107 PRs merged",
  accent: "var(--chain)",
  title: "Built Protocol X, the model that screens every agent tool call",
  points: [
    "Owned the tool-call guard end to end, from training data to production serving on AWS: replaced a 1.5B-parameter LLM guard with a ~421M-parameter encoder that judges each MCP call or result in a single forward pass, served as an int8 ONNX build on CPU.",
    "Red-teamed the agent firewall with a custom attack engine that hid known injection payloads in 6 formats the model had never seen. Revived the broken CI protocol fuzzer and closed the 4 policy bypasses it found.",
    "Top contributor to the repo: OAuth sign-in, Razorpay checkout, a hosted model API with scoped keys and rate limits, EC2 deploy scripts, the Python and TypeScript agent libraries, a VS Code extension and a GitHub Action.",
  ],
  metrics: [
    { from: "5.3%", to: "98.7%", l: "held-out attacks caught" },
    { from: "3.5 s", to: "0.27 s", l: "check time per call (CPU)" },
    { from: "19.8%", to: "0.3%", l: "AgentDojo attack success" },
    { from: "", to: "82.7%", l: "of 777 disguised red-team attacks caught" },
  ],
  diff: "+75.5k / −31.4k",
  tags: ["PyTorch", "Transformers", "ONNX Runtime", "FastAPI", "AWS EC2", "TypeScript"],
  href: "https://www.mastyf.ai/",
};

const openSource = [
  {
    name: "MLflow",
    stars: "27.7k",
    fix: "Fixed autologging being set up for the wrong library",
    pr: "#25135",
    accent: "var(--ai)",
    href: "https://github.com/mlflow/mlflow/pull/25135",
  },
  {
    name: "DeepEval",
    stars: "18.0k",
    fix: "Fixed CSV datasets breaking when loaded back in",
    pr: "#3049",
    accent: "var(--chain2)",
    href: "https://github.com/confident-ai/deepeval/pull/3049",
  },
  {
    name: "Stable-Baselines3",
    stars: "13.7k",
    fix: "Fixed n_steps being ignored with custom replay buffers",
    pr: "#2275",
    accent: "var(--web)",
    href: "https://github.com/DLR-RM/stable-baselines3/pull/2275",
  },
];

const contacts = [
  { label: "GitHub", value: "Koustav Manna", href: "https://www.github.com/Koustav-github", icon: Github },
  { label: "Email", value: "koustav.2005.manna@gmail.com", href: "mailto:koustav.2005.manna@gmail.com", icon: Mail },
  { label: "LinkedIn", value: "Koustav Manna", href: "https://www.linkedin.com/in/koustav-manna-b6a64330b/", icon: Linkedin },
  { label: "X", value: "Koustav Manna", href: "https://x.com/KoustavMan51112", icon: XIcon },
];

/* ── Page ─────────────────────────────────────────────────── */
export default function HomePage() {
  return (
    <div className="relative">
      {/* ── Hero ──────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-60" />
        <WorkspaceBackdrop />
        <div className="relative z-10 mx-auto max-w-shell wrap-gutter pb-20 pt-36 sm:pt-44">
          <motion.div variants={stagger(0.09, 0.05)} initial="hidden" animate="show">
            <motion.p variants={fadeUp} className="mb-7 flex items-center gap-2.5 text-base font-medium text-fg sm:text-lg">
              <span className="live-dot h-2 w-2 shrink-0 rounded-full bg-chain2" />
              Software developer, open to freelance work
            </motion.p>

            <motion.h1
              variants={fadeUp}
              className="gilded text-[clamp(4rem,11vw,8.5rem)] !leading-[0.98]"
            >
              Koustav
              <br />
              Manna
            </motion.h1>

            <motion.p
              variants={fadeUp}
              className="mt-8 max-w-2xl text-balance text-lg leading-relaxed text-fg-mute sm:text-xl"
            >
              I build software across three disciplines —{" "}
              <Link href="/webdev" className="text-fg underline decoration-web decoration-2 underline-offset-4 transition-colors hover:text-web">
                Full-Stack WebDev
              </Link>
              ,{" "}
              <Link href="/ai-ml" className="text-fg underline decoration-ai decoration-2 underline-offset-4 transition-colors hover:text-ai">
                AI &amp; Machine Learning
              </Link>
              , and{" "}
              <Link href="/others" className="text-fg underline decoration-chain decoration-2 underline-offset-4 transition-colors hover:text-chain">
                System Design
              </Link>
              .
            </motion.p>

            <motion.div variants={fadeUp} className="mt-10 flex flex-wrap items-center gap-3">
              <a href="#index" className="btn btn-solid">
                <FlipText label="Browse the work" light="#0a0a0b" />
                <ArrowRight size={15} />
              </a>
              <a href="#contact" className="btn btn-ghost">
                <FlipText label="Start a project" light="var(--fg)" />
              </a>
            </motion.div>
          </motion.div>
        </div>
      </section>


      {/* ── About (faint parallax portrait) ───────────────── */}
      <section className="relative overflow-hidden border-y border-line">
        <ParallaxPortrait src="/avatar.webp" opacity={0.14} align="left" />
        <Reveal as="div" className="relative z-10 mx-auto max-w-shell wrap-gutter py-24 sm:py-28">
          <motion.div variants={fadeUp} className="ml-auto max-w-xl">
            <h2 className="heading">About</h2>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-fg">
              An Undergrad who builds software. Working where
              the Web Development and AI overlap.
            </p>
            <div className="mt-6 space-y-4 text-pretty leading-relaxed text-fg-mute">
              <p>
                I&apos;m a Junior at Jadavpur University, my
                work lives in code. I write, ship
                production web apps with Next.js and FastAPI, and design Agentic AI systems with
                LangGraph and RAG and Design System Architecture.
              </p>
              <p>
                The Engineering background is the through-line: I approach problems
                with systems thinking and reason from first principles, whether the
                target is a gas-optimized contract or a retrieval pipeline.
              </p>
            </div>

            <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-5">
              {[
                { n: "3", l: "Disciplines" },
                { n: "50+", l: "OSS Merged" },
                { n: "10+", l: "Projects" },
                { n: "18+", l: "Tools" },
              ].map((s) => (
                <div key={s.l}>
                  <dt className="font-display text-3xl text-fg">{s.n}</dt>
                  <dd className="mt-1 text-sm text-fg-mute">{s.l}</dd>
                </div>
              ))}
            </dl>
          </motion.div>
        </Reveal>
      </section>

      {/* ── Work experience ───────────────────────────────── */}
      <Reveal id="work" className="mx-auto max-w-shell wrap-gutter py-20">
        <motion.h2 variants={fadeUp} className="heading mb-10">
          Work Experience
        </motion.h2>

        {/* internship */}
        <motion.h3 variants={fadeUp} className="subheading mb-5">Internship</motion.h3>
        <div className="focus-peek mb-14 border-t border-line">
          <motion.div variants={fadeUp} style={{ ["--accent" as string]: internship.accent }}>
            <a
              href={internship.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative grid grid-cols-[auto_1fr] items-start gap-x-5 gap-y-4 border-b border-line py-7 transition-colors sm:grid-cols-[5rem_minmax(0,15rem)_1fr_auto] sm:items-center sm:gap-x-8"
            >
              <span className="pointer-events-none absolute left-0 top-0 h-full w-0.5 origin-top scale-y-0 bg-accent transition-transform duration-300 ease-out group-hover:scale-y-100" />

              <span className="font-mono text-sm text-fg-faint tabular-nums transition-colors group-hover:text-accent sm:pl-2">
                01
              </span>

              {/* company identity */}
              <div className="min-w-0">
                <div className="truncate font-mono text-sm text-fg">
                  <FlipText label={internship.company} light={internship.accent} />
                </div>
                <div className="mt-1.5 text-xs text-fg-faint">{internship.what}</div>
                <div className="mt-3 flex flex-wrap items-center gap-3 font-mono text-[11px] text-fg-faint">
                  <span className="inline-flex items-center gap-1.5">
                    <Briefcase size={11} /> {internship.period}
                  </span>
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5"
                    style={{ color: internship.accent, borderColor: "color-mix(in srgb, currentColor 34%, transparent)" }}
                  >
                    <GitPullRequest size={11} /> {internship.prs}
                  </span>
                </div>
              </div>

              {/* the role */}
              <div className="col-span-2 sm:col-span-1">
                <div className="text-sm font-medium text-fg-mute">
                  {internship.role}
                </div>
                <h3 className="mt-1.5 font-display text-xl leading-snug text-fg sm:text-2xl">{internship.title}</h3>
                <ul className="mt-3 max-w-2xl space-y-2 text-sm leading-relaxed text-fg-mute">
                  {internship.points.map((p) => (
                    <li key={p} className="relative pl-4">
                      <span className="absolute left-0 top-[0.6em] h-1 w-1 rounded-full bg-accent" />
                      {p}
                    </li>
                  ))}
                </ul>
                <dl className="mt-5 grid max-w-2xl grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line lg:grid-cols-4">
                  {internship.metrics.map((m) => (
                    <div key={m.l} className="bg-bg px-3.5 py-3">
                      <dt className="font-mono text-sm tabular-nums text-fg">
                        {m.from && <span className="text-fg-faint line-through decoration-1">{m.from}</span>}
                        {m.from && <span className="mx-1 text-fg-faint">→</span>}
                        <span style={{ color: internship.accent }}>{m.to}</span>
                      </dt>
                      <dd className="mt-1 text-[11px] leading-snug text-fg-faint">{m.l}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  {internship.tags.map((t) => (
                    <span key={t} className="chip">{t}</span>
                  ))}
                  <span className="ml-1 font-mono text-[11px] text-fg-faint tabular-nums">
                    {internship.diff}
                  </span>
                </div>
              </div>

              <span className="hidden h-11 w-11 place-items-center rounded-full border border-line text-fg-mute transition-all duration-300 group-hover:border-accent group-hover:text-accent sm:grid">
                <ArrowUpRight size={18} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </a>
          </motion.div>
        </div>

        {/* open source */}
        <motion.div variants={fadeUp} className="mb-5 flex items-baseline justify-between gap-4">
          <h3 className="subheading">Open source</h3>
          <span className="shrink-0 text-sm text-fg-mute">50+ PRs merged</span>
        </motion.div>
        <div className="focus-dim grid gap-4 md:grid-cols-3">
          {openSource.map((o) => (
            <motion.div key={o.name} variants={fadeUp} style={{ ["--accent" as string]: o.accent }}>
              <a
                href={o.href}
                target="_blank"
                rel="noopener noreferrer"
                className="card group flex h-full flex-col p-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <h4 className="font-display text-xl text-fg">{o.name}</h4>
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-fg-mute">
                    <Star size={12} aria-label="Stars" /> {o.stars}
                  </span>
                </div>
                <p className="mb-5 mt-3 text-sm leading-relaxed text-fg-mute">{o.fix}</p>
                <span className="mt-auto flex items-center justify-between font-mono text-xs text-accent">
                  <span className="inline-flex items-center gap-1.5">
                    <GitPullRequest size={12} aria-hidden /> {o.pr} merged
                  </span>
                  <ArrowUpRight size={15} aria-hidden className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </span>
              </a>
            </motion.div>
          ))}
        </div>
      </Reveal>

{/* ── Index (signature) ─────────────────────────────── */}
      <Reveal id="index" className="mx-auto max-w-shell wrap-gutter py-20">
        <motion.div variants={fadeUp} className="mb-10 flex items-baseline justify-between gap-4">
          <h2 className="heading">Disciplines</h2>
        </motion.div>

        <div className="focus-peek border-t border-line">
          {disciplines.map((d) => (
            <motion.div key={d.href} variants={fadeUp} style={{ ["--accent" as string]: d.accent }}>
              <Link
                href={d.href}
                className="group relative grid grid-cols-[auto_1fr_auto] items-center gap-x-5 gap-y-3 border-b border-line py-7 transition-colors sm:grid-cols-[5rem_minmax(0,14rem)_1fr_auto] sm:gap-x-8"
              >
                <span className="pointer-events-none absolute left-0 top-0 h-full w-0.5 origin-top scale-y-0 bg-accent transition-transform duration-300 ease-out group-hover:scale-y-100" />

                <span className="font-mono text-sm text-fg-faint tabular-nums transition-colors group-hover:text-accent sm:pl-2">
                  {d.idx}
                </span>

                <h3 className="font-display text-3xl text-fg sm:text-4xl">
                  <FlipText label={d.name} light={d.accent} />
                </h3>

                <p className="col-span-2 max-w-md text-sm leading-relaxed text-fg-mute sm:col-span-1 sm:max-w-none">
                  {d.blurb}
                  <span className="mt-3 flex flex-wrap gap-1.5">
                    {d.stack.map((s) => (
                      <span key={s} className="chip">{s}</span>
                    ))}
                  </span>
                </p>

                <span className="hidden h-11 w-11 place-items-center rounded-full border border-line text-fg-mute transition-all duration-300 group-hover:border-accent group-hover:text-accent sm:grid">
                  <ArrowUpRight size={18} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </Link>
            </motion.div>
          ))}
        </div>
      </Reveal>

      {/* ── Stack ─────────────────────────────────────────── */}
      <Reveal className="mx-auto max-w-shell wrap-gutter py-20">
        <motion.h2 variants={fadeUp} className="heading mb-10">Stack</motion.h2>
        <div className="focus-dim grid grid-cols-1 gap-4 md:grid-cols-3">
          {stackGroups.map((g) => (
            <motion.div key={g.label} variants={fadeUp}>
              <StackCard title={g.label} items={g.items} color={g.color} />
            </motion.div>
          ))}
        </div>
      </Reveal>

      {/* ── Contact ───────────────────────────────────────── */}
      <Reveal id="contact" className="mx-auto max-w-shell wrap-gutter py-20">
        <div className="grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-start">
          <div>
            <motion.div variants={fadeUp}>
              <h2 className="heading">Freelance &amp; contact</h2>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-fg">
                Have something to build?
              </p>
              <p className="mt-5 max-w-md leading-relaxed text-fg-mute">
                I&apos;m open to freelance work in full-stack web development, AI / ML, and
                system design and MLOps. Fill in the form with a few details about your
                project and it comes straight to my inbox. I&apos;m also open to internships
                and collaborations.
              </p>
            </motion.div>

            <motion.div variants={fadeUp} className="focus-peek mt-10 border-t border-line">
              {contacts.map((c) => {
                const Icon = c.icon;
                return (
                  <a
                    key={c.label}
                    href={c.href}
                    target={c.href.startsWith("mailto") ? undefined : "_blank"}
                    rel="noopener noreferrer"
                    className="group flex items-center gap-4 border-b border-line py-5 transition-colors hover:bg-surface"
                  >
                    <Icon size={18} className="text-fg-faint transition-colors group-hover:text-fg" />
                    <div className="min-w-0 flex-1">
                      <div className="mb-0.5 text-sm text-fg">{c.label}</div>
                      <div className="font-mono text-sm text-fg-mute">
                        <FlipText label={c.value} light="var(--fg)" />
                      </div>
                    </div>
                    <ArrowUpRight size={16} className="text-fg-faint transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-fg" />
                  </a>
                );
              })}
            </motion.div>
          </div>

          <motion.div variants={fadeUp} className="relative">
            <EnquiryForm />
          </motion.div>
        </div>
      </Reveal>
    </div>
  );
}
