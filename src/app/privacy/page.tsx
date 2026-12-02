export const metadata = {
  title: "Privacy",
  description: "What the Buildemics Student Directory stores, who can see it, and how to remove it.",
};

export default function Privacy() {
  const h2 = "mt-8 text-xl font-semibold tracking-tight";
  return (
    <article className="mx-auto max-w-2xl space-y-3 rounded-2xl bg-white p-6 shadow-sm md:p-8">
      <h1 className="text-3xl font-semibold tracking-tight">Privacy</h1>
      <p className="text-sm text-ink/60">Buildemics Student Directory (demo build)</p>

      <h2 className={h2}>Nothing is public by default</h2>
      <p>
        Your profile is hidden until you turn on &ldquo;Show my profile in the Buildemics public directory&rdquo;{" "}
        <em>and</em> publish it. You can turn consent off at any time and your page disappears from the directory,
        the sitemap and <code>llms.txt</code> immediately.
      </p>

      <h2 className={h2}>What we store</h2>
      <ul className="list-disc space-y-1 pl-5">
        <li>Your sign-in email and name (from Google, if you use Google sign-in).</li>
        <li>The text extracted from your resume PDF and any project notes you type. The PDF file itself is not kept.</li>
        <li>The profile fields you review and publish: name, school, grade, headline, skills, subjects, research, projects and links.</li>
      </ul>

      <h2 className={h2}>What becomes public</h2>
      <p>
        Only the profile fields you published, and only while consent is on. Your email (for example your Gmail) is
        hidden unless you switch on &ldquo;Show this email on my profile&rdquo;; you can also show a different email
        instead. You can hide your school, your grade and your links individually. Hidden fields are removed from your card, your profile page, search, structured data
        and <code>llms.txt</code>. Public pages can be read by search engines and AI assistants, which may quote them.
      </p>

      <h2 className={h2}>AI processing</h2>
      <p>
        When you press &ldquo;Generate profile with AI&rdquo;, your resume text and notes are sent to Google&apos;s Gemini API
        to draft the profile. Do not include phone numbers, home addresses or other details you do not want processed.
        You can edit every field before anything is published.
      </p>

      <h2 className={h2}>Removing your data</h2>
      <p>
        Turn off consent to hide your profile straight away. To erase everything, use &ldquo;Delete my account and all
        data&rdquo; on your dashboard: your profile, resume text and notes are permanently removed and your card
        disappears from the directory, sitemap and <code>llms.txt</code>. Search engines and AI tools may keep copies
        they already fetched until they refresh.
      </p>
    </article>
  );
}
