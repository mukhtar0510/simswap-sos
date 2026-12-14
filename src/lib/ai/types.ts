import type {
  ConfirmationState,
  ExtractedFact,
  IncidentStatus,
  IncidentType,
  RecipientType,
  SourceCitation,
  TimelineEvent,
} from "@/types/domain";
import type { ComplaintOutput, ExtractionOutput, RecoveryPlanOutput, SummaryOutput } from "./schemas";

export interface IncidentContext {
  incident_type: IncidentType;
  status: IncidentStatus;
  confirmation_state: ConfirmationState;
  provider_name: string | null;
  occurred_at: string | null;
  occurred_at_uncertain: boolean;
  has_number_access: boolean | null;
  reference_number: string | null;
  /** Already redacted by the caller layer (index.ts redacts again defensively). */
  user_description: string;
}

export interface ExtractionInput {
  evidenceId: string;
  fileName: string | null;
  mimeType: string | null;
  description: string;
  /** Plain text content (text/plain files and manual notes). */
  text: string | null;
  /** Raw bytes for images and PDFs. */
  bytes: Uint8Array | null;
  incident: IncidentContext;
}

export interface SummaryInput {
  incident: IncidentContext;
  facts: Array<Pick<ExtractedFact, "field" | "value" | "confidence" | "review_state" | "corrected_value">>;
  timeline: Array<Pick<TimelineEvent, "event_type" | "description" | "event_at" | "provenance">>;
  evidence: Array<{ description: string; file_name: string | null; extraction_status: string }>;
  completed_actions: string[];
}

export interface SourcePassage {
  source_id: string;
  organization: string;
  title: string;
  section: string | null;
  text: string;
  source_status: SourceCitation["source_status"];
}

export interface RecoveryTemplateInput {
  key: string;
  title: string;
  why_it_matters: string;
  prepare: string[];
  priority: string;
}

export interface RecoveryPlanInput {
  incident: IncidentContext;
  facts: SummaryInput["facts"];
  dependencies: Array<{ service_name: string; group: string; status: string }>;
  templates: RecoveryTemplateInput[];
  passages: SourcePassage[];
}

export interface ComplaintInput {
  recipient_type: RecipientType;
  incident: IncidentContext;
  facts: SummaryInput["facts"];
  timeline: SummaryInput["timeline"];
  dependencies: RecoveryPlanInput["dependencies"];
  completed_actions: string[];
  passages: SourcePassage[];
}

/** Provider-agnostic adapter. Gemini and the mock both implement it. */
export interface AiProvider {
  readonly id: "gemini" | "mock";
  readonly model: string;
  extractEvidence(input: ExtractionInput): Promise<ExtractionOutput>;
  summarizeIncident(input: SummaryInput): Promise<SummaryOutput>;
  generateRecoveryPlan(input: RecoveryPlanInput): Promise<RecoveryPlanOutput>;
  draftComplaint(input: ComplaintInput): Promise<ComplaintOutput>;
}
