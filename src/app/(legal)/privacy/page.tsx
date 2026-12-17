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
      intro="SIMSwap SOS handles sensitive information about a stressful event. This page says plainly what we keep, where it goes, who can see it and how you can remove it."
    >
      <LegalSection title="The short version">
        <ul>
          <li>Your case records are private to your account. Other customers cannot see them.</li>
          <li>We do not sell your data or use it for advertising.</li>
          <li>AI features run only when you ask for them, and their output is labelled.</li>
          <li>You can delete an incident, or your whole account, in Settings.</li>
          <li>In demo mode, fictional data stays in your browser and is not sent to our servers.</li>
        </ul>
      </LegalSection>

      <LegalSection title="What we store">
        <ul>
          <li>
            <strong>Account details:</strong> you sign in with Google. Google shares your name and email address with
            us; we never see or store your Google password. You can also set an optional display name.
          </li>
          <li>
            <strong>Incident records:</strong> what you write about the incident, the timeline, your checklist progress,
            the list of services that depend on your number, and complaint drafts.
          </li>
          <li>
            <strong>Evidence files:</strong> screenshots, PDFs, text files and typed notes you upload or add. Files are
            limited to 4 MB each and 25 items per case.
          </li>
          <li>
            <strong>AI-generated material:</strong> details AI reads from your evidence, summaries, checklist steps and
            complaint drafts. Each item keeps a label showing where it came from and whether you reviewed or changed it.
          </li>
          <li>
            <strong>Minimal activity records:</strong> a note that an action happened (for example, a file was uploaded),
            with a time. These do not contain the content of your evidence.
          </li>
          <li>
            <strong>Office portal records:</strong> if you are telecom staff, your staff sign-in details and the office
            cases you create or handle. The staff portal has its own sign-in and its own tables.
          </li>
        </ul>
        <p>
          SIMSwap SOS does not ask for passwords, PINs, one-time codes, BVN, full card numbers or bank logins. Do not
          enter or upload them. If you do by mistake, delete that evidence.
        </p>
      </LegalSection>

      <LegalSection title="Where it is kept">
        <p>
          In the live service, your account, records and files are stored with Supabase (database, sign-in and file
          storage). Evidence files go in private storage. They are not public, and the app opens them only through
          short-lived links after checking that the file belongs to your account. Database rules restrict each record to
          the account that created it. The app is hosted on Vercel.
        </p>
        <p>
          The telecom office portal is separate. Staff access needs an office staff record, and office staff cannot read
          customer incident records.
        </p>
        <p>
          In demo mode, data is fictional and stays in your browser storage (or in memory when browser storage is
          blocked). It is not sent to our servers.
        </p>
      </LegalSection>

      <LegalSection title="AI processing">
        <p>
          When you ask for a summary, extracted details, a checklist or a complaint draft, the relevant text and files
          from that incident are sent from our server to Google Gemini, which returns suggestions. Our API key is kept on
          the server and is never sent to your browser. AI output can be wrong or incomplete, so review it before you
          rely on it.
        </p>
        <p>
          In demo mode, a local mock generator runs in your browser. It does not send your data to Gemini. The local
          demo does not read text from uploaded images.
        </p>
      </LegalSection>

      <LegalSection title="What we do not do">
        <ul>
          <li>We do not sell your data.</li>
          <li>We do not use your data for advertising or cross-site tracking.</li>
          <li>We do not contact your mobile provider, bank, regulator or the police on your behalf. You submit anything yourself.</li>
          <li>We do not use your records to make decisions about your credit, employment or access to services.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Sharing">
        <p>
          We use service providers to run the app: Supabase for database, sign-in and file storage; Vercel for hosting;
          and Google Gemini for AI features you request. They process data for us to provide those services. We may also
          share information if the law requires it. We do not share your records with other customers or with telecom
          staff through the office portal.
        </p>
      </LegalSection>

      <LegalSection title="Your control and deletion">
        <p>
          In Settings you can edit your display name. Your email address and password are managed in your Google account. You can delete all incident data
          (keeping your account), or delete your account, which removes your incidents, evidence files, profile and
          sign-in. Deletion is permanent and we cannot restore anything afterwards.
        </p>
        <p>
          In demo mode, you can clear the demo data on this device from Settings or by clearing your browser storage.
        </p>
        <p>
          Backups kept by our infrastructure providers may hold deleted data for a short period before they expire. The
          exact backup retention period and contact details must be confirmed before public launch.
        </p>
      </LegalSection>

      <LegalSection title="Cookies and local storage">
        <p>
          We use cookies to keep you signed in. We use your browser&apos;s storage for short notices and, in demo mode
          only, to hold fictional demo data on your device. We do not use advertising or cross-site tracking cookies.
        </p>
      </LegalSection>

      <LegalSection title="Security">
        <p>
          We use encryption in transit, private file storage and per-account access rules. No system is perfectly secure,
          and we cannot promise that data will never be exposed.
        </p>
      </LegalSection>

      <LegalSection title="Not legal or financial advice">
        <p>
          SIMSwap SOS organizes information you give it. It does not detect or reverse a SIM swap, does not guarantee
          recovery of any number or account, and is not legal, financial or professional advice.
        </p>
      </LegalSection>

      <LegalSection title="Changes and contact">
        <p>
          If this policy changes in a way that matters, we will update the date above and tell signed-in users. Contact
          details must be added before public launch. See also the{" "}
          <Link href="/terms" className="text-accent-strong underline underline-offset-2">
            Terms of Use
          </Link>{" "}
          and the{" "}
          <Link href="/faq" className="text-accent-strong underline underline-offset-2">
            FAQ
          </Link>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
