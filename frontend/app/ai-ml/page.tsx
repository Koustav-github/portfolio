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

const accentVars = {
  ["--accent" as string]: "#9a86e6",
  ["--accent-soft" as string]: "rgba(154,134,230,0.12)",
  ["--accent-line" as string]: "rgba(154,134,230,0.34)",
};

const lifecycle = [
  { icon: Database, label: "Data", desc: "Collection, cleaning, versioning" },
  { icon: Layers, label: "Features", desc: "Transforms + augmentation" },
  { icon: Cpu, label: "Train", desc: "GPU, schedulers, checkpoints" },
  { icon: LineChart, label: "Evaluate", desc: "Metrics, validation, ablations" },
  { icon: Server, label: "Serve", desc: "API, quantization, monitoring" },
];

const principles = [
  "Reproducible training (seeds + configs)",
  "Experiment tracking with W&B / MLflow",
  "Evaluation on held-out and adversarial data",
  "Transfer learning & fine-tuning",
  "Quantization for fast inference",
  "Monitored, versioned model serving",
];

const stack = [
  { group: "Deep Learning", items: ["PyTorch", "TensorFlow", "Keras", "JAX", "CUDA"] },
  { group: "Classical ML", items: ["scikit-learn", "XGBoost", "pandas", "NumPy", "SciPy"] },
  { group: "LLMs & Agents", items: ["Hugging Face", "Transformers", "LangChain", "LangGraph", "RAG"] },
  { group: "MLOps", items: ["FastAPI", "Docker", "ONNX", "W&B", "MLflow"] },
];

const projects = [
  {
    title: "Protocol X",
    description:
      "Tool-call guard classifier built for mastyf.ai. Replaced a 1.5B-parameter LLM guard with a ~421M-parameter encoder that judges each MCP tool call or result in one forward pass: held-out attacks caught rose from 5.3% to 98.7%, and an int8 ONNX build checks a call in 0.27 s on CPU in production on AWS. Cut AgentDojo attack success from 19.8% to 0.3% across 349 attacked cases with no loss on normal tasks, and caught 82.7% of 777 red-team attacks disguised in structures it never trained on.",
    tags: ["PyTorch", "Transformers", "ONNX Runtime", "FastAPI", "AWS EC2"],
    live: "https://www.mastyf.ai/protocol-x",
  },
  {
    title: "Verity",
    description:
      "CI/CD for ML models. Takes a trained scikit-learn, XGBoost or LightGBM model, identifies it with LLM help, gates it on quality and system checks, versions it and serves it in its own Fargate container (about 24 ms proxy overhead). Monitoring re-scores live quality as delayed labels arrive over rolling 15-minute windows and raises CloudWatch alerts with a cooldown.",
    tags: ["FastAPI", "XGBoost", "PostgreSQL", "Docker", "ECS Fargate"],
    github: "https://github.com/Koustav-github/Verity",
  },
  { title: "FreshlyFishy", description: "An AI/ML project built in Python.", tags: ["Python", "ML"], github: "https://github.com/Koustav-github?tab=repositories", image: "/Freshly_fishy.webp" },
];

const code = `# CNN image classifier: model and training loop (PyTorch)
import torch
import torch.nn as nn
import torch.nn.functional as F

class SmallCNN(nn.Module):
    def __init__(self, num_classes=10):
        super().__init__()
        self.conv1 = nn.Conv2d(3, 32, 3, padding=1)
        self.conv2 = nn.Conv2d(32, 64, 3, padding=1)
        self.pool = nn.MaxPool2d(2)
        self.fc = nn.Linear(64 * 8 * 8, num_classes)

    def forward(self, x):
        x = self.pool(F.relu(self.conv1(x)))
        x = self.pool(F.relu(self.conv2(x)))
        x = torch.flatten(x, 1)
        return self.fc(x)

model = SmallCNN().to("cuda")
optimizer = torch.optim.AdamW(model.parameters(), lr=3e-4)
criterion = nn.CrossEntropyLoss()

for images, labels in train_loader:
    images, labels = images.to("cuda"), labels.to("cuda")
    optimizer.zero_grad()
    loss = criterion(model(images), labels)
    loss.backward()
    optimizer.step()`;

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
                  text={"Artificial Intelligence /\nMachine Learning"}
                  className="text-[clamp(2.6rem,6.5vw,4.25rem)] [&_.signature-line]:mx-auto [&_.signature-pen]:mx-auto [--underline-drop:-0.09em]"
                />
              </motion.h1>
              <motion.p variants={fadeUp} className="mx-auto mt-7 max-w-lg text-pretty leading-relaxed text-fg-mute">
                I train neural networks, fine-tune transformers, and build LLM systems
                with retrieval and agents, and I take them past the notebook to a
                served, monitored model.
              </motion.p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── ML lifecycle ──────────────────────────────────── */}
      <Reveal className="mx-auto max-w-shell wrap-gutter py-20">
        <div className="grid gap-12 lg:grid-cols-[1fr_1fr] lg:items-start">
          <motion.div variants={fadeUp}>
            <h2 className="heading">The ML lifecycle</h2>
            <p className="mt-4 max-w-md leading-relaxed text-fg-mute">
              Every model I build goes through the same five stages, from raw data
              to a served endpoint. I track and version each one so a result can be
              traced back and run again.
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

      {/* ── Code ──────────────────────────────────────────── */}
      <Reveal className="mx-auto max-w-shell wrap-gutter py-20">
        <motion.div variants={fadeUp} className="mb-8">
          <h2 className="heading">Implementation</h2>
          <p className="mt-4 max-w-md leading-relaxed text-fg-mute">A small convolutional network for image classification and the loop that trains it, in PyTorch.</p>
        </motion.div>
        <motion.div variants={fadeUp}>
          <CodeBlock code={code} filename="train.py" lang="py" label="Python" maxHeight={460} />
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
