import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import { AmbientBackground } from "@/components/AmbientBackground";
import "./globals.css";

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: { default: "SIMSwap SOS", template: "%s · SIMSwap SOS" },
  description:
    "Organize a suspected SIM replacement: record what happened, keep evidence, and follow source-backed recovery steps through official channels.",
  applicationName: "SIMSwap SOS",
  openGraph: {
    type: "website",
    siteName: "SIMSwap SOS",
    title: "SIMSwap SOS",
    description:
      "A workspace for people in Nigeria who suspect their SIM was replaced without permission. Record what happened, keep evidence, follow source-backed steps.",
  },
  twitter: { card: "summary", title: "SIMSwap SOS" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${plexSans.variable} ${plexMono.variable} h-full antialiased`}>
      <head>
        {/* Apply the saved theme before first paint so the page does not flash. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var s=localStorage.getItem('sos-theme');var d=s?s==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;if(d)document.documentElement.setAttribute('data-theme','dark');}catch(e){}})();",
          }}
        />
      </head>
      <body className="min-h-full bg-bg text-text">
        <AmbientBackground />
        <div className="relative z-10 flex min-h-screen flex-col">{children}</div>
      </body>
    </html>
  );
}
