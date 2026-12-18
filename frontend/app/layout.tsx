import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import MotionProvider from "@/components/MotionProvider";
import SmoothScroll from "@/components/SmoothScroll";
import Loader from "@/components/Loader";
import Cursor from "@/components/Cursor";
import GuestPen from "@/components/GuestPen";
import { Analytics } from "@vercel/analytics/next";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const title = "Koustav Manna, machine learning";
const description =
  "I train and ship deep learning models, most recently a 421M-parameter encoder that screens AI agents' tool calls in production. AI/ML intern at mastyf.ai and a junior at Jadavpur University.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title,
  description,
  keywords: [
    "Koustav Manna",
    "Machine Learning",
    "Deep Learning",
    "PyTorch",
    "Transformers",
    "Model Evaluation",
    "AI Agent Security",
    "MLOps",
    "Open Source Contributor",
    "Jadavpur University",
  ],
  icons: "/avatar-face.webp",
  authors: [{ name: "Koustav Manna" }],
  // the picture is app/opengraph-image.png
  openGraph: { title, description, type: "website", siteName: "Koustav Manna" },
  twitter: { card: "summary_large_image", title, description },
};

// the guest pen asks for a name only when there is a database to keep it in
const keepsNames = Boolean(
  process.env.SUPABASE_URL && (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY),
);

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
            <div data-site className="relative flex min-h-screen flex-col">
              <Navbar />
              <main className="relative flex-1 overflow-x-clip">{children}</main>
              <SiteFooter />
            </div>
          </SmoothScroll>
          <GuestPen keepsNames={keepsNames} />
        </MotionProvider>
        <Analytics />
      </body>
    </html>
  );
}
