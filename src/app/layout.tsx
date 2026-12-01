import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { auth, signOut } from "@/auth";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Buildemics Student Directory", template: "%s | Buildemics" },
  description: "Public directory of Buildemics students: research, projects and skills.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen antialiased">
        <header className="border-b border-ink/10 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
            <a href="/" className="text-lg font-bold text-ink">
              Build<span className="text-spark">emics</span>
            </a>
            {session?.user ? (
              <div className="flex items-center gap-3">
                {session.user.isAdmin && (
                  <a href="/admin" className="text-sm font-semibold text-spark hover:text-deep">
                    Admin
                  </a>
                )}
                <a href="/dashboard" className="text-sm font-semibold text-spark hover:text-deep">
                  My profile
                </a>
                <form
                  action={async () => {
                    "use server";
                    await signOut({ redirectTo: "/" });
                  }}
                >
                  <button className="rounded-lg border border-ink/20 px-3 py-1.5 text-sm font-semibold hover:bg-lavender">
                    Sign out
                  </button>
                </form>
              </div>
            ) : (
              <a href="/login" className="rounded-lg bg-spark px-4 py-2 text-sm font-semibold text-white hover:bg-deep">
                Sign in
              </a>
            )}
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 pb-10 text-sm text-ink/60">
          <a href="/privacy" className="hover:text-spark">Privacy</a>
          {" · "}
          <a href="/llms.txt" className="hover:text-spark">llms.txt</a>
          {" · "}
          <a href="/sitemap.xml" className="hover:text-spark">Sitemap</a>
        </footer>
      </body>
    </html>
  );
}
