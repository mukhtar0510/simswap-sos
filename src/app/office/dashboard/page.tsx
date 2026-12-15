import type { Metadata } from "next";
import { OfficePortal } from "@/components/office/OfficePortal";

export const metadata: Metadata = {
  title: "Case desk",
  description: "Case queue, assignment, customer communication and verification for telecom SIM office staff.",
};

export default function OfficeDashboardPage() {
  return <OfficePortal />;
}
