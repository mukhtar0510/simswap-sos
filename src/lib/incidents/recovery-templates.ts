import type { IncidentType, Priority } from "@/types/domain";

export interface RecoveryTemplate {
  key: string;
  title: string;
  why_it_matters: string;
  prepare: string[];
  priority: Priority;
}

/**
 * Deterministic baseline actions. Deliberately contains NO deadlines, SLAs, phone numbers,
 * fees or regulatory rules. Specific rules only ever come from cited knowledge sources.
 */
const T = {
  contact_provider: (p: Priority): RecoveryTemplate => ({
    key: "contact_provider",
    title: "Contact your mobile provider through its official channel",
    why_it_matters:
      "Only your provider can check what happened to your line and tell you what it can do. Use the official channel shown on the provider's own website or app, not a number sent in a message.",
    prepare: ["Your phone number", "Your account or registration details", "When you noticed the problem", "Any screenshots or messages you saved"],
    priority: p,
  }),
  record_reference: {
    key: "record_reference",
    title: "Record any complaint or reference number you are given",
    why_it_matters: "A reference number lets you and the provider refer to the same case in later conversations and complaints.",
    prepare: ["The date and time you contacted them", "The channel you used", "The name or ID of the person you spoke to, if given"],
    priority: "high",
  } as RecoveryTemplate,
  preserve_evidence: {
    key: "preserve_evidence",
    title: "Preserve your evidence",
    why_it_matters: "Screenshots, messages, receipts and call logs help you describe what happened accurately later.",
    prepare: ["Screenshots of unexpected messages or alerts", "Transaction or login notifications", "Notes about what you saw and when"],
    priority: "high",
  } as RecoveryTemplate,
  review_accounts: (p: Priority): RecoveryTemplate => ({
    key: "review_dependent_accounts",
    title: "Review accounts that depend on this phone number",
    why_it_matters:
      "Banking, email, social and messaging accounts may use this number for verification. Review each one through that service's own official account recovery process.",
    prepare: ["The list of services linked to your number (see your dependency list)", "Which services you can still sign in to from a trusted device"],
    priority: p,
  }),
  contact_bank: {
    key: "contact_bank",
    title: "Contact your bank through its official channel",
    why_it_matters: "Your bank can review recent activity on your accounts and explain how to protect them. Use the contact details on your card or the bank's own app or website.",
    prepare: ["Your account details held by the bank", "A list of any transactions you do not recognise"],
    priority: "high",
  } as RecoveryTemplate,
  escalate_regulator: {
    key: "escalate_regulator",
    title: "Consider escalating to the regulator once the provider route is exhausted",
    why_it_matters:
      "If your provider does not resolve the issue, you may be able to raise a complaint with the regulator. Check the cited official source for how and when.",
    prepare: ["Your provider complaint reference", "A timeline of your contacts with the provider", "Copies of your evidence"],
    priority: "low",
  } as RecoveryTemplate,
  keep_log: {
    key: "keep_log",
    title: "Keep a log of every follow-up",
    why_it_matters: "A dated record of calls, messages and replies makes it easier to follow up and to write a clear complaint.",
    prepare: ["Date, channel and outcome of each contact"],
    priority: "normal",
  } as RecoveryTemplate,
  check_outage: {
    key: "check_outage",
    title: "Check with your provider whether there is a wider network issue",
    why_it_matters: "Loss of service is not always a SIM problem. Your provider's official channels can tell you whether a wider outage affects you.",
    prepare: ["Your location", "When the service stopped"],
    priority: "high",
  } as RecoveryTemplate,
  report_lost_device: {
    key: "report_lost_device",
    title: "Ask your provider and bank how to protect your SIM and accounts after a lost or stolen phone",
    why_it_matters: "A lost phone and its SIM may give someone access to messages and codes. The provider and your services can explain their own protection options.",
    prepare: ["Your phone number", "Your device details (model, and IMEI if you have it)", "When and where it was lost"],
    priority: "urgent",
  } as RecoveryTemplate,
};

export function getRecoveryTemplates(incidentType: IncidentType): RecoveryTemplate[] {
  switch (incidentType) {
    case "suspected_sim_swap":
    case "confirmed_unauthorized_swap": {
      const urgent: Priority = "urgent";
      return [
        T.contact_provider(urgent),
        T.review_accounts(urgent),
        T.contact_bank,
        T.preserve_evidence,
        T.record_reference,
        T.keep_log,
        T.escalate_regulator,
      ];
    }
    case "lost_or_stolen_phone":
      return [T.report_lost_device, T.contact_provider("urgent"), T.review_accounts("high"), T.contact_bank, T.record_reference, T.escalate_regulator];
    case "network_outage":
      return [T.check_outage, T.contact_provider("normal"), T.preserve_evidence, T.record_reference, T.escalate_regulator];
    case "unsure":
    default:
      return [T.check_outage, T.contact_provider("high"), T.review_accounts("normal"), T.preserve_evidence, T.record_reference, T.escalate_regulator];
  }
}
