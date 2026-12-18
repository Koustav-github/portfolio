"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import Reveal, { fadeUp, stagger } from "@/components/Reveal";
import CodeBlock from "@/components/CodeBlock";
import ProjectCard from "@/components/ProjectCard";
import ParallaxPortrait from "@/components/ParallaxPortrait";
import StackCard from "@/components/StackCard";
import Signature from "@/components/Signature";

const accentVars = {
  ["--accent" as string]: "#d6a84a",
  ["--accent-soft" as string]: "rgba(214,168,74,0.12)",
  ["--accent-line" as string]: "rgba(214,168,74,0.32)",
};

const pillars = [
  {
    title: "System Design",
    desc: "Systems that keep working as load grows: how data is partitioned and cached, and which consistency trade-offs that forces.",
    points: ["Horizontal scaling & sharding", "Caching + CDN strategy", "Message queues (Kafka)", "CAP & consistency trade-offs"],
  },
  {
    title: "HFT / Low-Latency",
    desc: "Trading systems where microseconds count, from the order book down to how data sits in the CPU cache.",
    points: ["Limit order book & matching", "Lock-free data structures", "Market-data ingestion", "Backtesting & risk checks"],
  },
  {
    title: "MLOps",
    desc: "Getting a model from a notebook into production, and keeping every step automated, versioned and monitored.",
    points: ["Experiment tracking & model registry", "Reproducible pipelines (DVC + CI)", "Eval gates before promotion", "Drift & latency monitoring"],
  },
];

const mlopsLoop = [
  {
    t: "Version",
    d: "Data, code, and weights move together. DVC + Git so any model in production traces back to one commit, one dataset hash, one seed.",
    tools: ["DVC", "Git", "LakeFS"],
  },
  {
    t: "Track",
    d: "Every run logs its parameters, metrics and artifacts, so no result lives only in a notebook cell. The model registry records what is staged and what is live.",
    tools: ["MLflow", "W&B"],
  },
  {
    t: "Automate",
    d: "Pipelines are written as code. Retraining runs on a schedule, and CI reruns the whole pipeline on every PR so the training path keeps working.",
    tools: ["Airflow", "GitHub Actions"],
  },
  {
    t: "Gate",
    d: "A model is promoted only after it passes eval suites, beats the current model on regression baselines, and holds up on per-slice metrics.",
    tools: ["DeepEval", "pytest"],
  },
  {
    t: "Serve",
    d: "Inference runs in a container behind a versioned API, quantized or compiled to ONNX where latency matters, with canary rollouts and a one-command rollback.",
    tools: ["Docker", "ONNX", "BentoML"],
  },
  {
    t: "Watch",
    d: "Drift, data quality, latency and cost on one dashboard, with alerts that can trigger retraining.",
    tools: ["Prometheus", "Evidently"],
  },
];

const stack = [
  { group: "System Design", items: ["Distributed Systems", "Caching", "Kafka", "Redis", "Load Balancing", "Sharding"] },
  { group: "HFT / Latency", items: ["C++", "Order Books", "Backtesting", "Market Data", "WebSockets", "Lock-Free"] },
  { group: "MLOps", items: ["MLflow", "DVC", "Airflow", "BentoML", "ONNX", "Evidently"] },
  { group: "Infra", items: ["Docker", "Kubernetes", "GitHub Actions", "Postgres", "gRPC", "Prometheus"] },
];

const projects = [
  { title: "Verity", description: "CI/CD for ML models: evaluation gates, a versioned registry, containerized serving and production monitoring, with no manual deployment steps.", tags: ["Python", "MLOps", "CI/CD", "Docker"], github: "https://github.com/Koustav-github/Verity" },
  { title: "Exam Management", description: "An exam management system built in Python with Mako templates.", tags: ["Python", "Mako", "SQL"], github: "https://github.com/Koustav-github/ExamManagement" },
];

const code = `# Cache-aside read-through with Redis
import json
import redis

cache = redis.Redis(host="localhost", port=6379, decode_responses=True)
TTL = 300  # seconds

def get_user(user_id: str) -> dict:
    key = f"user:{user_id}"
    cached = cache.get(key)
    if cached:
        return json.loads(cached)            # cache hit

    user = db.fetch_user(user_id)            # miss -> source of truth
    cache.set(key, json.dumps(user), ex=TTL) # populate cache
    return user

def invalidate(user_id: str) -> None:
    cache.delete(f"user:{user_id}")          # drop the entry after a write`;

export default function OthersPage() {
  return (
    <div className="relative" style={accentVars}>
      {/* ── Hero ──────────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b border-line">
        <ParallaxPortrait src="/workspace.webp" opacity={0.18} align="center" />
        <div className="relative z-10 mx-auto max-w-shell wrap-gutter pb-16 pt-32 sm:pt-40">
          <motion.div variants={stagger(0.08, 0.05)} initial="hidden" animate="show">
            <motion.div variants={fadeUp}>
              <Link href="/" className="inline-flex items-center gap-2 font-mono text-xs text-fg-faint transition-colors hover:text-fg">
                <ArrowLeft size={13} /> index
              </Link>
            </motion.div>

            <div className="mt-10 text-center">
              <motion.h1 variants={fadeUp}>
                <Signature text="Others" className="text-[clamp(3.5rem,9vw,5rem)] [--underline-drop:-0.15em]" />
              </motion.h1>
              <motion.p variants={fadeUp} className="mx-auto mt-7 max-w-lg text-pretty leading-relaxed text-fg-mute">
                Everything else I work on: system design, low-latency trading
                systems, and the MLOps that takes a model from a notebook to
                production and keeps it working there.
              </motion.p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Pillars ───────────────────────────────────────── */}
      <Reveal className="mx-auto max-w-shell wrap-gutter py-20">
        <motion.h2 variants={fadeUp} className="heading mb-10">What I work on</motion.h2>
        <div className="grid gap-10 border-t border-line pt-8 lg:grid-cols-3">
          {pillars.map((p) => {
            return (
              <motion.div key={p.title} variants={fadeUp}>
                <div>
                  <h3 className="font-display text-xl text-fg">{p.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-fg-mute">{p.desc}</p>
                  <ul className="mt-4 space-y-2">
                    {p.points.map((pt) => (
                      <li key={pt} className="flex items-center gap-2.5 text-sm text-fg-mute">
                        <span className="h-1 w-1 rounded-full" style={{ background: "var(--accent)" }} />
                        {pt}
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            );
          })}
        </div>
      </Reveal>

      {/* ── MLOps loop ────────────────────────────────────── */}
      <Reveal className="mx-auto max-w-shell wrap-gutter py-20">
        <motion.div variants={fadeUp} className="mb-10">
          <h2 className="heading">MLOps</h2>
          <p className="mt-4 max-w-xl text-pretty leading-relaxed text-fg-mute">
            Six stages take a model from a notebook result to something a team can
            ship, trust and roll back. I automate each one.
          </p>
        </motion.div>

        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {mlopsLoop.map((m, i) => (
            <motion.li
              key={m.t}
              variants={fadeUp}
              className="flex flex-col border border-line p-6"
            >
              <div className="flex flex-1 flex-col">
                <div className="mb-3 flex items-baseline gap-3">
                  <span className="text-sm text-fg-faint tabular-nums">{i + 1}</span>
                  <h3 className="font-display text-xl text-fg">{m.t}</h3>
                </div>
                <p className="flex-1 text-sm leading-relaxed text-fg-mute">{m.d}</p>
                <div className="mt-5 flex flex-wrap gap-1.5">
                  {m.tools.map((tool) => (
                    <span key={tool} className="chip">{tool}</span>
                  ))}
                </div>
              </div>
            </motion.li>
          ))}
        </ol>
      </Reveal>

      {/* ── Stack ─────────────────────────────────────────── */}
      <Reveal className="mx-auto max-w-shell wrap-gutter py-20">
        <motion.h2 variants={fadeUp} className="heading mb-10">Toolkit</motion.h2>
        <div className="focus-dim grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stack.map((s) => (
            <motion.div key={s.group} variants={fadeUp}>
              <StackCard title={s.group} items={s.items} color="var(--accent)" />
            </motion.div>
          ))}
        </div>
      </Reveal>

      {/* ── Code ──────────────────────────────────────────── */}
      <Reveal className="mx-auto max-w-shell wrap-gutter py-20">
        <motion.div variants={fadeUp} className="mb-8">
          <h2 className="heading">System design</h2>
          <p className="mt-4 max-w-md leading-relaxed text-fg-mute">A cache-aside read with Redis: check the cache, fall back to the database on a miss, then fill the cache for next time.</p>
        </motion.div>
        <motion.div variants={fadeUp}>
          <CodeBlock code={code} filename="cache.py" lang="py" label="Python" maxHeight={460} />
        </motion.div>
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
