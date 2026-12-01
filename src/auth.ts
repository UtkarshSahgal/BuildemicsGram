import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";

const adminEmails = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

async function upsertUser(email: string, name?: string | null, image?: string | null) {
  const normalized = email.toLowerCase();
  return db.user.upsert({
    where: { email: normalized },
    update: {
      ...(name ? { name } : {}),
      ...(image ? { image } : {}),
      // ADMIN_EMAILS is the source of truth: adding OR removing an email takes effect at next sign-in.
      isAdmin: adminEmails.includes(normalized),
    },
    create: {
      email: normalized,
      name: name ?? null,
      image: image ?? null,
      isAdmin: adminEmails.includes(normalized),
    },
  });
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true, // we deploy behind a platform proxy (Vercel); host is taken from its headers
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET
      ? [Google({ clientId: process.env.AUTH_GOOGLE_ID, clientSecret: process.env.AUTH_GOOGLE_SECRET })]
      : []),
    Credentials({
      name: "Test login",
      credentials: { email: {}, password: {} },
      async authorize(creds) {
        const email = String(creds?.email ?? "").toLowerCase();
        const password = String(creds?.password ?? "");
        const okEmail = process.env.TEST_LOGIN_EMAIL?.toLowerCase();
        const okPass = process.env.TEST_LOGIN_PASSWORD;
        if (!okEmail || !okPass) return null;
        if (!safeEqual(email, okEmail) || !safeEqual(password, okPass)) return null;
        const user = await upsertUser(email, "Test Reviewer");
        return { id: user.id, email: user.email, name: user.name };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      // Google: create/update our own User row on sign-in.
      if (account?.provider === "google") {
        if (!user.email) return false;
        await upsertUser(user.email, user.name, user.image);
      }
      return true;
    },
    async jwt({ token }) {
      // Attach our DB user id + admin flag to the token once.
      if (token.email && !token.uid) {
        const u = await db.user.findUnique({ where: { email: token.email } });
        if (u) {
          token.uid = u.id;
          token.isAdmin = u.isAdmin;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (token.uid) session.user.id = token.uid as string;
      session.user.isAdmin = Boolean(token.isAdmin);
      return session;
    },
  },
});
