import { PRIVACY_LAST_UPDATED, PRIVACY_SECTIONS } from '../models/privacyPolicy';

export function PrivacyScreen() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 text-text-primary">
      <h1 className="text-3xl font-bold">Privacy Policy</h1>
      <p className="mt-2 text-sm text-text-secondary">Last updated {PRIVACY_LAST_UPDATED}</p>
      {PRIVACY_SECTIONS.map((section) => (
        <section key={section.heading} className="mt-8">
          <h2 className="text-xl font-semibold">{section.heading}</h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph} className="mt-3 leading-relaxed">
              {paragraph}
            </p>
          ))}
        </section>
      ))}
    </main>
  );
}
