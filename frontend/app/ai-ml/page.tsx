"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Database, Layers, Cpu, LineChart, Server } from "lucide-react";
import Reveal, { fadeUp, stagger } from "@/components/Reveal";
import CodeBlock from "@/components/CodeBlock";
import ProjectCard from "@/components/ProjectCard";
import ParallaxPortrait from "@/components/ParallaxPortrait";
import StackCard from "@/components/StackCard";
import Signature from "@/components/Signature";
import { WRITEUP } from "@/lib/site";

const accentVars = {
  ["--accent" as string]: "#9a86e6",
  ["--accent-soft" as string]: "rgba(154,134,230,0.12)",
  ["--accent-line" as string]: "rgba(154,134,230,0.34)",
};

const lifecycle = [
  { icon: Database, label: "Data", desc: "Collection, cleaning, versioning" },
  { icon: Layers, label: "Features", desc: "Transforms + augmentation" },
  { icon: Cpu, label: "Train", desc: "GPU, schedulers, checkpoints" },
  { icon: LineChart, label: "Evaluate", desc: "Held-out sets, red-teaming, ablations" },
  { icon: Server, label: "Serve", desc: "API, quantization, monitoring" },
];

const principles = [
  "Seeded runs that can be repeated",
  "Transfer learning and fine-tuning",
  "Testing on held-out and adversarial data",
  "Calibration and threshold tuning",
  "int8 quantization for CPU inference",
  "Versioned, monitored serving",
];

const stack = [
  { group: "Deep Learning", items: ["PyTorch", "TensorFlow", "Keras", "Transformers", "YOLOv8"] },
  { group: "Classical ML", items: ["scikit-learn", "XGBoost", "LightGBM", "pandas", "NumPy"] },
  { group: "Evaluation", items: ["AgentDojo", "Red-teaming", "Calibration", "Grad-CAM", "Ablations"] },
  { group: "Serving", items: ["ONNX Runtime", "FastAPI", "Docker", "SageMaker", "MLflow"] },
];

const projects = [
  {
    title: "Protocol X",
    description:
      "The classifier behind mastyf.ai's agent firewall. A 421M-parameter encoder that judges each MCP tool call or result in one forward pass, replacing a 1.5B-parameter LLM guard. It catches 98.7% of held-out attacks, wrongly blocked none of 180 harmless look-alikes, and runs as an int8 ONNX build in 0.27 s on CPU. It still misses about one in six of the attacks my red-team engine disguises.",
    tags: ["PyTorch", "Transformers", "ONNX Runtime", "FastAPI", "AWS EC2"],
    live: "https://www.mastyf.ai/protocol-x",
    writeup: WRITEUP,
  },
  {
    title: "Model Surgery",
    description:
      "What breaks when you merge two language models by joining their neurons? Our team trained small BDH models (209K parameters) from scratch and ran 99 merges across 11 vocabulary overlaps, 3 seeds and 3 datasets. Our hypothesis, that damage follows neuron overlap, failed: the correlation flips sign once the runs aren't averaged. Shared vocabulary predicts it instead (r = −0.99). Built for DataForge 2026.",
    tags: ["PyTorch", "Trained from scratch", "Model merging", "Ablations"],
    github: "https://github.com/Koustav-github/KDAG-Dataforge",
    live: "https://bdh-merger.vercel.app",
  },
  {
    title: "FreshlyFishy",
    description:
      "Grades how fresh a fish is from a photo. YOLOv8 finds the fish (93.8% mAP@50), U²-Net separates it from the background, and an EfficientNetV2-S fine-tuned in two phases grades it (94.4% accuracy, 0.98 ROC-AUC). Grad-CAM shows which parts of the fish decided it. Profiling found U²-Net was the bottleneck, and inference went from 130 s to 13 s. Built with Satyam Singh.",
    tags: ["TensorFlow", "YOLOv8", "Transfer learning", "Grad-CAM", "SageMaker"],
    github: "https://github.com/Koustav-github/Fish-Freshness",
    live: "https://fish-freshness-vert.vercel.app/",
    image: "/Freshly_fishy.webp",
  },
  {
    title: "Verity",
    description:
      "CI/CD for ML models. Takes a trained scikit-learn, XGBoost or LightGBM model, gates it on quality and system checks, versions it, and serves it in its own Fargate container with about 24 ms of proxy overhead. Monitoring scores the live model again as labels arrive.",
    tags: ["FastAPI", "XGBoost", "PostgreSQL", "Docker", "ECS Fargate"],
    github: "https://github.com/Koustav-github/Verity",
  },
];

// from KDAG-Dataforge, unchanged
const code = `CONCAT_TENSORS: dict[str, int] = {
    "decoder": 0,       # (n, D)
    "encoder": 2,       # (nh, D, n)
    "encoder_v": 2,     # (nh, D, n)
    "attn.freqs": 3,    # (1, 1, 1, n) — buffer, not a parameter
}
AVERAGE_TENSORS: tuple[str, ...] = ("lm_head", "embed.weight")


def _blend(out: BDH, a: BDH, b: BDH, concat: bool) -> BDH:
    ta = dict(a.named_parameters()) | {"attn.freqs": a.attn.freqs}
    tb = dict(b.named_parameters()) | {"attn.freqs": b.attn.freqs}
    to = dict(out.named_parameters()) | {"attn.freqs": out.attn.freqs}
    with torch.no_grad():
        for name, axis in CONCAT_TENSORS.items():
            if concat:
                to[name].copy_(torch.cat([ta[name], tb[name]], dim=axis))
            else:
                to[name].copy_((ta[name] + tb[name]) / 2)
        for name in AVERAGE_TENSORS:
            to[name].copy_((ta[name] + tb[name]) / 2)
    return out.eval()`;

export default function AiMlPage() {
  return (
    <div className="relative metal-purple" style={accentVars}>
      {/* ── Hero ──────────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b border-line">
        <ParallaxPortrait src="/aiml.webp" opacity={0.16} align="center" />
        <div className="relative z-10 mx-auto max-w-shell wrap-gutter pb-16 pt-32 sm:pt-40">
          <motion.div variants={stagger(0.08, 0.05)} initial="hidden" animate="show">
            <motion.div variants={fadeUp}>
              <Link href="/" className="inline-flex items-center gap-2 font-mono text-xs text-fg-faint transition-colors hover:text-fg">
                <ArrowLeft size={13} /> index
              </Link>
            </motion.div>

            <div className="mt-10 text-center">
              <motion.h1 variants={fadeUp}>
                <Signature
                  once
                  text={"Artificial Intelligence /\nMachine Learning"}
                  className="text-[clamp(2.6rem,6.5vw,4.25rem)] [&_.signature-line]:mx-auto [&_.signature-pen]:mx-auto [--underline-drop:-0.09em]"
                />
              </motion.h1>
              <motion.p variants={fadeUp} className="mx-auto mt-7 max-w-lg text-pretty leading-relaxed text-fg-mute">
                I train and fine-tune deep learning models, attack them to find out
                where they fail, and serve the ones that hold up.
              </motion.p>
            </div>
          </motion.div>
        </div>
      </section>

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

      {/* ── Code ──────────────────────────────────────────── */}
      <Reveal className="mx-auto max-w-shell wrap-gutter py-20">
        <motion.div variants={fadeUp} className="mb-8">
          <h2 className="heading">Merging two models</h2>
          <p className="mt-4 max-w-md leading-relaxed text-fg-mute">The merge step from Model Surgery. Every tensor with a neuron axis is joined along it, so both parents survive whole, and the rest are averaged. The averaging branch is the control: joining beat it in all 33 runs it was tested on.</p>
        </motion.div>
        <motion.div variants={fadeUp}>
          <CodeBlock code={code} filename="merge.py" lang="py" label="Python" source="https://github.com/Koustav-github/KDAG-Dataforge/blob/HEAD/model/src/bdh_surgery/merge.py" />
        </motion.div>
      </Reveal>

      {/* ── ML lifecycle ──────────────────────────────────── */}
      <Reveal className="mx-auto max-w-shell wrap-gutter py-20">
        <div className="grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-start">
          <motion.div variants={fadeUp}>
            <h2 className="heading">The ML lifecycle</h2>
            <p className="mt-4 max-w-md leading-relaxed text-fg-mute">
              The five stages I take a model through, from raw data to a served
              endpoint.
            </p>
            <ul className="mt-7 space-y-3">
              {principles.map((p) => (
                <li key={p} className="flex items-center gap-3 text-sm text-fg-mute">
                  <span className="h-1 w-1 rounded-full" style={{ background: "var(--accent)" }} />
                  {p}
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div variants={fadeUp} className="overflow-hidden rounded-[4px] border border-line bg-raised">
            <div className="border-b border-line bg-surface px-4 py-2.5">
              <span className="text-xs text-fg-mute">Pipeline</span>
            </div>
            <div className="p-5">
              {lifecycle.map((s, i) => {
                const Icon = s.icon;
                return (
                  <div key={s.label}>
                    <div className="flex items-center gap-3 rounded-[4px] border border-line bg-bg p-3">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[3px]" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>
                        <Icon size={14} />
                      </span>
                      <span className="flex-1">
                        <span className="block font-mono text-xs text-fg">{s.label}</span>
                        <span className="block font-mono text-[11px] text-fg-faint">{s.desc}</span>
                      </span>
                      <span className="font-mono text-[10px] text-fg-faint tabular-nums">{i + 1}/{lifecycle.length}</span>
                    </div>
                    {i < lifecycle.length - 1 && (
                      <div className="ml-7 h-3 w-px" style={{ background: "var(--accent-line)" }} />
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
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
    </div>
  );
}
