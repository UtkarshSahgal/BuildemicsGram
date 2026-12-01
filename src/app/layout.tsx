import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Buildemics Student Directory", template: "%s | Buildemics" },
  description: "Public directory of Buildemics students: research, projects and skills.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen antialiased">
        <header className="border-b border-ink/10 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
            <a href="/" className="text-lg font-bold text-ink">
              Build<span className="text-spark">emics</span>
            </a>
            <a href="/dashboard" className="rounded-lg bg-spark px-4 py-2 text-sm font-semibold text-white hover:bg-deep">
              Sign in
            </a>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
