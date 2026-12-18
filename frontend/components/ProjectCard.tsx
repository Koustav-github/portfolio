"use client";

import Link from "next/link";
import { ArrowRight, ExternalLink, Github } from "lucide-react";

interface ProjectCardProps {
  title: string;
  description: string;
  tags: string[];
  github?: string;
  live?: string;
  /** a page on this site about the project */
  writeup?: string;
  /** optional screenshot shown faded in the background on hover */
  image?: string;
}

export default function ProjectCard({
  title,
  description,
  tags,
  github,
  live,
  writeup,
  image,
}: ProjectCardProps) {
  return (
    <article className="card group relative flex h-full flex-col overflow-hidden p-6">
      {/* hover background screenshot — fades in behind the content */}
      {image && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100"
        >
          <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url('${image}')` }} />
          {/* scrim keeps the text readable over the image */}
          <div
            className="absolute inset-0"
            style={{ background: "linear-gradient(180deg, rgba(10,10,11,0.55) 0%, rgba(10,10,11,0.82) 100%)" }}
          />
        </div>
      )}

      {/* accent edge on hover */}
      <span
        className="pointer-events-none absolute left-0 top-0 h-full w-0.5 origin-top scale-y-0 transition-transform duration-300 ease-out group-hover:scale-y-100"
        style={{ background: "var(--accent)" }}
      />

      <div className="relative z-10 flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-4">
          <h3 className="font-display text-xl text-fg">{title}</h3>
          {/* always visible: touch and keyboard users never hover */}
          <div className="flex shrink-0 items-center gap-3 pt-1 text-fg-mute">
            {github && (
              <a href={github} target="_blank" rel="noopener noreferrer" aria-label={`${title} source on GitHub`} className="transition-colors hover:text-fg">
                <Github size={16} />
              </a>
            )}
            {live && (
              <a href={live} target="_blank" rel="noopener noreferrer" aria-label={`${title} live site`} className="transition-colors hover:text-fg">
                <ExternalLink size={16} />
              </a>
            )}
          </div>
        </div>

        <p className="mt-2.5 flex-1 text-sm leading-relaxed text-fg-mute">{description}</p>

        <div className="mt-5 flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span key={tag} className="chip">
              {tag}
            </span>
          ))}
        </div>

        {writeup && (
          <Link
            href={writeup}
            className="mt-5 inline-flex w-fit items-center gap-2 text-sm text-accent underline-offset-4 hover:underline"
          >
            Read the write-up <ArrowRight size={14} aria-hidden />
          </Link>
        )}
      </div>
    </article>
  );
}
