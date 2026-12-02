import { redirect } from "next/navigation";
import { AuthError } from "next-auth";
import { auth, signIn } from "@/auth";

export const metadata = { title: "Sign in" };

const hasGoogle = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if ((await auth())?.user) redirect("/dashboard");
  const { error } = await searchParams;

  async function testLogin(formData: FormData) {
    "use server";
    try {
      await signIn("credentials", {
        email: formData.get("email"),
        password: formData.get("password"),
        redirectTo: "/dashboard",
      });
    } catch (e) {
      if (e instanceof AuthError) redirect("/login?error=1");
      throw e; // redirects are thrown errors; let them through
    }
  }

  async function googleLogin() {
    "use server";
    await signIn("google", { redirectTo: "/dashboard" });
  }

  const input =
    "w-full rounded-lg border border-ink/20 bg-white px-3 py-2 outline-none focus:border-spark focus:ring-2 focus:ring-spark/20";

  return (
    <div className="mx-auto max-w-md space-y-6 rounded-2xl bg-white p-8 shadow-sm">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
        <p className="mt-1 text-sm text-ink/70">Create or manage your Buildemics student profile.</p>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          Sign-in failed. Check your details and try again.
        </p>
      )}

      {hasGoogle && (
        <form action={googleLogin}>
          <button className="w-full rounded-full bg-spark px-4 py-2.5 font-semibold text-white hover:bg-deep">
            Continue with Google
          </button>
        </form>
      )}

      <form action={testLogin} className="space-y-3 rounded-xl bg-lavender p-4">
        <p className="text-sm font-semibold">Reviewer test login</p>
        <input name="email" type="email" required placeholder="Email" className={input} />
        <input name="password" type="password" required placeholder="Password" className={input} />
        <button className="w-full rounded-full border border-spark px-4 py-2 font-semibold text-spark hover:bg-white">
          Sign in with test account
        </button>
      </form>
    </div>
  );
}
