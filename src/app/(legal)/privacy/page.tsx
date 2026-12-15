import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection } from "@/components/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What SIMSwap SOS stores, who processes it, and how you can delete it.",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro="SIMSwap SOS handles sensitive information about a stressful event. This page says plainly what we keep, where it goes and how you can remove it."
    >
      <LegalSection title="What we store">
        <ul>
          <li>
            <strong>Account details:</strong> your email address, your password (stored as a hash by our sign-in provider, never
            readable by us) and an optional display name.
          </li>
          <li>
            <strong>Incident records:</strong> what you write about the incident, the timeline, your checklist progress, the list of
            services that depend on your number, and complaint drafts.
          </li>
          <li>
            <strong>Evidence files:</strong> screenshots, PDFs and other files you upload.
          </li>
          <li>
            <strong>Extracted details:</strong> facts an AI model reads from your evidence, kept with a label showing where they came
            from and whether you reviewed them.
          </li>
          <li>
            <strong>Minimal activity records:</strong> a note that an action happened (for example, a file was uploaded), with a time.
            These do not contain the content of your evidence.
          </li>
        </ul>
        <p>
          SIMSwap SOS does not ask for passwords, PINs, one-time codes, BVN, full card numbers or bank logins. Do not enter or upload
          them. If you do by mistake, delete that evidence.
        </p>
      </LegalSection>

      <LegalSection title="Where it is kept">
        <p>
          Your account, records and files are stored with Supabase (database, sign-in and file storage). Evidence files go in private
          storage. They are not public, and the app opens them only through short-lived links after checking that the file is yours.
          Database rules restrict each record to the account that created it. The app is hosted on Vercel.
        </p>
      </LegalSection>

      <LegalSection title="AI processing">
        <p>
          When you ask for analysis, a checklist or a complaint draft, the relevant text and files from that incident are sent from our
          server to Google Gemini, which returns suggestions. Our API key is kept on the server and is never sent to your browser. AI
          output can be wrong or incomplete, so review it before you rely on it.
        </p>
      </LegalSection>

      <LegalSection title="What we do not do">
        <ul>
          <li>We do not sell your data.</li>
          <li>We do not use your data for advertising.</li>
          <li>We do not contact your mobile provider, bank, regulator or the police on your behalf. You submit anything yourself.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Your control and deletion">
        <p>
          In Settings you can edit your display name and change your email or password. You can delete all incident data (keeping your
          account), or delete your account, which removes your incidents, evidence files, profile and sign-in. Deletion is permanent and
          we cannot restore anything afterwards.
        </p>
        <p>
          Backups kept by our infrastructure providers may hold deleted data for a short period before they expire. [Retention periods to
          be confirmed before launch.]
        </p>
      </LegalSection>

      <LegalSection title="Cookies and local storage">
        <p>
          We use cookies to keep you signed in. We use your browser&apos;s storage for short notices and, in demo mode only, to hold
          fictional demo data on your device. We do not use advertising or cross-site tracking cookies.
        </p>
      </LegalSection>

      <LegalSection title="Security">
        <p>
          We use encryption in transit, private file storage and per-account access rules. No system is perfectly secure, and we cannot
          promise that data will never be exposed.
        </p>
      </LegalSection>

      <LegalSection title="Not legal advice">
        <p>
          SIMSwap SOS organizes information you give it. It does not detect or reverse a SIM swap, does not guarantee recovery of any
          number or account, and is not legal advice.
        </p>
      </LegalSection>

      <LegalSection title="Changes and contact">
        <p>
          If this policy changes in a way that matters, we will update the date above and tell signed-in users. Contact details: [to be
          added before launch]. See also the{" "}
          <Link href="/terms" className="text-accent-strong underline underline-offset-2">
            Terms of Use
          </Link>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
