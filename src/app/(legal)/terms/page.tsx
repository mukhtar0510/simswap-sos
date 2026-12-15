import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "The rules for using SIMSwap SOS and what it can and cannot do.",
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Use"
      intro="By creating an account or using SIMSwap SOS you agree to these terms. They are written to be read."
    >
      <LegalSection title="What the service is">
        <p>
          SIMSwap SOS is a workspace for organizing a suspected SIM replacement: recording what happened, keeping evidence, listing the
          services that depend on your number, following a checklist backed by cited sources, and preparing complaint drafts.
        </p>
      </LegalSection>

      <LegalSection title="What it is not">
        <ul>
          <li>It does not detect a SIM swap. It only knows what you tell it.</li>
          <li>It does not reverse a SIM swap, recover your number, freeze or secure any account.</li>
          <li>It does not contact your provider, bank or regulator, and it does not submit complaints for you.</li>
          <li>It does not promise any outcome or response time.</li>
          <li>It is not legal, financial or professional advice, and it is not affiliated with any provider, bank or regulator.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Your account">
        <p>
          Give accurate details and keep your password to yourself. You are responsible for activity under your account. Tell us if you
          think someone else has accessed it.
        </p>
      </LegalSection>

      <LegalSection title="What you may put in">
        <p>
          Only add information you have the right to share. Never enter or upload passwords, PINs, one-time codes, BVN, full card
          numbers or bank login details. Do not use the service to harass anyone, to file false reports, or to attack the service.
        </p>
      </LegalSection>

      <LegalSection title="AI-assisted content">
        <p>
          Some details and suggestions are produced by an AI model (Google Gemini). They can be wrong or incomplete. Every item is labelled
          with where it came from. Review it, and check the cited official source before acting on it.
        </p>
      </LegalSection>

      <LegalSection title="Your data">
        <p>
          Your records stay yours. How we store and process them is described in the{" "}
          <Link href="/privacy" className="text-accent-strong underline underline-offset-2">
            Privacy Policy
          </Link>
          . You can delete your data or your account at any time in Settings.
        </p>
      </LegalSection>

      <LegalSection title="Availability and liability">
        <p>
          The service is provided as it is, without a guarantee that it will always be available or error-free. To the extent the law
          allows, we are not liable for losses that result from using it or from relying on its content. [Liability wording to be reviewed
          before launch.]
        </p>
      </LegalSection>

      <LegalSection title="Changes and contact">
        <p>
          We may update these terms. The date above shows the latest version, and we will tell signed-in users about changes that matter.
          Contact details: [to be added before launch].
        </p>
      </LegalSection>
    </LegalPage>
  );
}
