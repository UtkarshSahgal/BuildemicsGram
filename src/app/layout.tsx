import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { auth, signOut } from "@/auth";
import { SITE_URL } from "@/lib/site";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Buildemics Student Directory", template: "%s | Buildemics" },
  description: "Public directory of Buildemics students: research, projects and skills.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  return (
    <html lang="en" className={inter.variable}>
      <body className="flex min-h-screen flex-col antialiased">
        <header className="sticky top-0 z-40 border-b border-ink/10 bg-white/70 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
            <a href="/" className="text-lg font-semibold tracking-tight text-ink">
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
                  <button className="rounded-full bg-lavender px-4 py-1.5 text-sm font-semibold hover:bg-mist">
                    Sign out
                  </button>
                </form>
              </div>
            ) : (
              <a href="/login" className="rounded-full bg-spark px-5 py-2 text-sm font-semibold text-white hover:bg-deep">
                Sign in
              </a>
            )}
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
        <footer className="mt-8 bg-night text-sm text-white/70">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-8">
            <p>
              <span className="font-semibold text-white">
                Build<span className="text-lilac">emics</span>
              </span>{" "}
              Student Directory
            </p>
            <nav className="flex flex-wrap gap-x-4 gap-y-1">
              <a href="/privacy" className="hover:text-white">Privacy</a>
              <a href="/llms.txt" className="hover:text-white">llms.txt</a>
              <a href="/sitemap.xml" className="hover:text-white">Sitemap</a>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
