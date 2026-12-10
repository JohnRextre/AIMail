import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AIMail - AI-Email Outreach System | FSudoLab",
  description:
    "AI-email outreach system for FSudoLab with AI draft writing, team check-and-approve, and flexible daily sending batches.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased scroll-smooth`}
    >
      <body className="min-h-full flex flex-col bg-white text-[#14092A] selection:bg-[#5B18E6]/15 selection:text-[#5B18E6]">
        {children}
      </body>
    </html>
  );
}
