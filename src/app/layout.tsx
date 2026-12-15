import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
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
    <html lang="en" className={`${plexSans.variable} ${plexMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-bg text-text">{children}</body>
    </html>
  );
}
