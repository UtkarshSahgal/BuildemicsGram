import { redirect } from "next/navigation";
import { auth } from "@/auth";

export const metadata = { title: "Your profile" };

export default async function Dashboard() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <section className="rounded-2xl bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold">Welcome, {session.user.name ?? session.user.email}</h1>
      <p className="mt-2 text-ink/70">Your profile tools will appear here in the next steps.</p>
    </section>
  );
}
