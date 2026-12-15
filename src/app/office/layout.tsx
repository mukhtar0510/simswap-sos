import type { Metadata } from "next";
import "./office.css";

export const metadata: Metadata = {
  title: { default: "SIM Office Desk", template: "%s · SIM Office Desk" },
  description:
    "Separate case management portal for telecom SIM office staff: case queue, assignment, customer communication log, provider verification and audit trail.",
};

export default function OfficeLayout({ children }: { children: React.ReactNode }) {
  return <div className="office-portal">{children}</div>;
}
