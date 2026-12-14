import type { Metadata } from "next";
import { IncidentForm } from "@/components/IncidentForm";

export const metadata: Metadata = { title: "New incident | SIMSwap SOS" };

export default function NewIncidentPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-ink-50">Start an incident record</h1>
        <p className="mt-1 text-sm text-ink-300">
          Write down what you know. It does not need to be complete, and nothing here is sent to your provider.
        </p>
      </div>
      <IncidentForm />
    </div>
  );
}
