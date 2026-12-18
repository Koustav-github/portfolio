import Link from "next/link";
import { Mail, Linkedin, Github } from "lucide-react";
import { CV, EMAIL, GITHUB, LINKEDIN, X_PROFILE } from "@/lib/site";

function XIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.746l7.73-8.835L1.254 2.25H8.08l4.259 5.632L18.244 2.25Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
    </svg>
  );
}

const socials = [
  { label: "Email", href: `mailto:${EMAIL}`, icon: Mail },
  { label: "Github", href: GITHUB, icon: Github },
  { label: "LinkedIn", href: LINKEDIN, icon: Linkedin },
  { label: "X", href: X_PROFILE, icon: XIcon },
];

export default function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto max-w-shell wrap-gutter py-12">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-3 text-sm text-fg-mute">Looking for a machine learning internship for summer 2027</p>
            <div className="flex flex-wrap gap-x-7 gap-y-2 font-display text-2xl text-fg">
              <Link href="/#contact" className="underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-fg">
                Send me a message
              </Link>
              <a href={CV} target="_blank" className="underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-fg">
                Read my CV
              </a>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {socials.map(({ label, href, icon: Icon }) => (
              <a
                key={label}
                href={href}
                target={href.startsWith("mailto") ? undefined : "_blank"}
                rel="noopener noreferrer"
                aria-label={label}
                className="grid h-10 w-10 place-items-center rounded-[3px] border border-line text-fg-mute transition-colors hover:border-fg hover:text-fg"
              >
                <Icon size={16} />
              </a>
            ))}
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-line pt-6 text-xs text-fg-faint sm:flex-row sm:items-center sm:justify-between">
          <span>© {year} Koustav Manna, Jadavpur University</span>
          <span>I also take freelance work in machine learning, web development and MLOps.</span>
        </div>
      </div>
    </footer>
  );
}
