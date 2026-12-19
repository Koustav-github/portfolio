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
    title: "MLOps",
    desc: "Getting a trained model into production, and noticing when it stops being good enough to stay there.",
    points: ["Evaluation gates before promotion", "A versioned model registry", "One container per model version", "Quality checks on live traffic"],
  },
  {
    title: "System Design",
    desc: "The services around a model: who may call it, how often, and what happens when a part of it is down.",
    points: ["Scoped API keys", "Rate limits per workspace", "Sandboxed model execution", "Deploys that fail without taking the service down"],
  },
  {
    title: "Agent Security",
    desc: "Attacking mastyf.ai's agent firewall before someone else does, and closing what gets through.",
    points: ["Injection payloads in 6 unseen formats", "Protocol fuzzing in CI", "4 policy bypasses found and closed", "AgentDojo benchmark runs"],
  },
];

// the stages a model goes through in Verity
const mlopsLoop = [
  {
    t: "Identify",
    d: "Reads the uploaded model in a sandbox to find its framework, task and input shape. The sandbox has no credentials, because loading a pickle runs its code.",
    tools: ["scikit-learn", "XGBoost", "LightGBM"],
  },
  {
    t: "Evaluate",
    d: "Scores the model on labelled data it hasn't seen, and measures latency, memory and CPU in the same run.",
    tools: ["scikit-learn"],
  },
  {
    t: "Gate",
    d: "Promotes the model only if every threshold passes. A metric that couldn't be measured counts as a failure.",
    tools: ["Python"],
  },
  {
    t: "Register",
    d: "Stores the version, its scores and its files, and archives the version it replaces, so any past one can be opened again.",
    tools: ["PostgreSQL", "Alembic", "S3"],
  },
  {
    t: "Serve",
    d: "Builds a container from the environment the model was trained in and puts it behind a predict endpoint, locally or on AWS.",
    tools: ["Docker", "ECS Fargate", "FastAPI"],
  },
  {
    t: "Watch",
    d: "Compares each 15 minutes of traffic with the 15 before, and runs the same gate again as real labels come in.",
    tools: ["CloudWatch"],
  },
];

const stack = [
  { group: "MLOps", items: ["MLflow", "ONNX Runtime", "SageMaker", "Modal", "DeepEval"] },
  { group: "Cloud", items: ["ECS Fargate", "Lambda", "EC2", "S3", "CloudWatch"] },
  { group: "Infra", items: ["Docker", "GitHub Actions", "PostgreSQL", "Redis", "Alembic"] },
  { group: "Testing", items: ["pytest", "Vitest", "Protocol fuzzing", "Red-teaming", "AgentDojo"] },
];

const projects = [
  { title: "Verity", description: "CI/CD for ML models: evaluation gates, a versioned registry, a container per model and monitoring in production, with no manual deployment steps.", tags: ["FastAPI", "PostgreSQL", "Docker", "ECS Fargate", "CloudWatch"], github: "https://github.com/Koustav-github/Verity" },
];

// from Verity, unchanged
const code = `_OPS = {
    ">=": lambda actual, target: actual >= target,
    "<=": lambda actual, target: actual <= target,
    ">": lambda actual, target: actual > target,
    "<": lambda actual, target: actual < target,
}


def apply_thresholds(*, scores, thresholds):
    """Compare scores against the thresholds as applied, returning (verdict, failed_on).

    A threshold whose metric was skipped or could not be measured is a failure, not a
    silent pass — a gate nobody could evaluate has not been cleared.
    """
    failed_on = []
    for threshold in thresholds:
        actual = scores.get(threshold["metric"])
        op = _OPS.get(threshold["op"])
        if actual is None or op is None or not op(actual, threshold["value"]):
            failed_on.append({**threshold, "actual": actual})
    return ("pass" if not failed_on else "fail"), failed_on`;

export default function OthersPage() {
  return (
    <div className="relative" style={accentVars}>
      {/* ── Hero ──────────────────────────────────────────── */}
      <section data-hero data-scene="title" className="relative overflow-hidden border-b border-line">
        <ParallaxPortrait src="/workspace.webp" opacity={0.18} align="center" />
        <div className="relative z-10 mx-auto max-w-shell wrap-gutter pb-16 pt-32 sm:pt-40">
          <motion.div variants={stagger(0.08, 0.05)} initial="hidden" animate="show">
            <motion.div data-back variants={fadeUp}>
              <Link href="/" className="inline-flex items-center gap-2 font-mono text-xs text-fg-faint transition-colors hover:text-fg">
                <ArrowLeft size={13} /> index
              </Link>
            </motion.div>

            <div className="mt-10 text-center">
              <motion.h1 variants={fadeUp}>
                <Signature once text="Others" className="text-[clamp(3.5rem,9vw,5rem)] [--underline-drop:-0.15em]" />
              </motion.h1>
              <motion.p variants={fadeUp} className="mx-auto mt-7 max-w-lg text-pretty leading-relaxed text-fg-mute">
                What it takes to keep a model in production: MLOps, the systems
                around it, and attacking it before someone else does.
              </motion.p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Pillars ───────────────────────────────────────── */}
      <Reveal scene="calm" className="mx-auto max-w-shell wrap-gutter py-20">
        <motion.h2 variants={fadeUp} className="heading mb-10">What I work on</motion.h2>
        <div data-plate className="grid gap-10 border-t border-line pt-8 lg:grid-cols-3">
          {pillars.map((p) => {
            return (
              <motion.div key={p.title} variants={fadeUp}>
                <div>
                  <h3 className="font-display text-xl text-fg">{p.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-fg-mute">{p.desc}</p>
                  <ul className="mt-4 space-y-2">
                    {p.points.map((pt) => (
                      <li key={pt} className="flex items-baseline gap-2.5 text-sm text-fg-mute">
                        <span className="h-1 w-1 shrink-0 -translate-y-[0.2em] rounded-full" style={{ background: "var(--accent)" }} />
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
      <Reveal scene="loop6" className="mx-auto max-w-shell wrap-gutter py-20">
        <motion.div variants={fadeUp} className="mb-10">
          <h2 className="heading">From model to service</h2>
          <p className="mt-4 max-w-xl text-pretty leading-relaxed text-fg-mute">
            The six stages a trained model goes through in Verity, my CI/CD tool
            for ML models. One call runs all of them.
          </p>
        </motion.div>

        <ol className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {mlopsLoop.map((m, i) => (
            <motion.li
              key={m.t}
              variants={fadeUp}
              data-plate
              className="flex flex-col border-t border-line pt-5"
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
      <Reveal scene="calm" className="mx-auto max-w-shell wrap-gutter py-20">
        <motion.h2 variants={fadeUp} className="heading mb-10">Toolkit</motion.h2>
        <div className="focus-dim grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {stack.map((s) => (
            <motion.div key={s.group} variants={fadeUp}>
              <StackCard title={s.group} items={s.items} color="var(--accent)" />
            </motion.div>
          ))}
        </div>
      </Reveal>

      {/* ── Code ──────────────────────────────────────────── */}
      <Reveal scene="gate" className="mx-auto max-w-shell wrap-gutter py-20">
        <motion.div variants={fadeUp} className="mb-8">
          <h2 className="heading">The promotion gate</h2>
          <p className="mt-4 max-w-md leading-relaxed text-fg-mute">The check in Verity that decides whether a model goes live. Monitoring calls the same function later, so a live model is held to the rules it was promoted under.</p>
        </motion.div>
        <motion.div variants={fadeUp}>
          <CodeBlock code={code} filename="score.py" lang="py" label="Python" source="https://github.com/Koustav-github/Verity/blob/HEAD/server/agents/brain2/nat/score.py" />
        </motion.div>
      </Reveal>

      {/* ── Projects ──────────────────────────────────────── */}
      <Reveal scene="calm" className="mx-auto max-w-shell wrap-gutter py-20">
        <motion.h2 variants={fadeUp} className="heading mb-10">Project</motion.h2>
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
