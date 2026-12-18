import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import MotionProvider from "@/components/MotionProvider";
import SmoothScroll from "@/components/SmoothScroll";
import Loader from "@/components/Loader";
import Cursor from "@/components/Cursor";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Koustav Manna — Software Developer",
  description:
    "Koustav Manna — software developer working across three disciplines: full-stack web, AI / ML & deep learning, and systems (system design, HFT, MLOps). Open-source contributor to MLflow, DeepEval, and Stable-Baselines3. Jadavpur University.",
  keywords: [
    "Koustav Manna",
    "Software Developer",
    "Full Stack Developer",
    "Machine Learning",
    "Deep Learning",
    "PyTorch",
    "System Design",
    "HFT",
    "MLOps",
    "MLflow",
    "Open Source Contributor",
    "Next.js",
    "Jadavpur University",
  ],
  icons: "/avatar-face.webp",
  authors: [{ name: "Koustav Manna" }],
  openGraph: {
    title: "Koustav Manna",
    description:
      "Full-stack web, AI / ML, and systems — system design, HFT, and MLOps. One engineer, three disciplines.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // suppressHydrationWarning: the script below may add data-intro-seen before React loads
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        {/* intro already played in this tab: hide the loading screen before the
            first paint, instead of flashing it until the scripts load */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{sessionStorage.getItem("km_intro")&&document.documentElement.setAttribute("data-intro-seen","")}catch(e){}',
          }}
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen bg-bg text-fg antialiased">
        <Loader />
        <Cursor />
        <MotionProvider>
          <SmoothScroll>
            <div className="relative flex min-h-screen flex-col">
              <Navbar />
              <main className="relative flex-1 overflow-x-clip">{children}</main>
              <SiteFooter />
            </div>
          </SmoothScroll>
        </MotionProvider>
        <Analytics />
      </body>
    </html>
  );
}
