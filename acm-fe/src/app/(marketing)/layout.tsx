import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Newsreader } from "next/font/google";
import "./marketing.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-marketing-sans",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  variable: "--font-marketing-serif",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-marketing-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ACME Pay — Global Compensation Infrastructure",
  description:
    "One source of truth for every salary, in every country. Decoupled 3-pillar pay bands, atomic bulk imports, and AI pay drift detection.",
};

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className={`${inter.variable} ${newsreader.variable} ${jetbrainsMono.variable} marketing-scope min-h-screen bg-[#F7F6F2] text-[#141413] antialiased`}
    >
      {children}
    </div>
  );
}
