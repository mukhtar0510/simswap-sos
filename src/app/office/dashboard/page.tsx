import type { Metadata } from "next";
import { OfficePortal } from "@/components/office/OfficePortal";

export const metadata: Metadata = {
  title: "Office portal",
  description: "Prototype case queue for SIM office staff at different network offices.",
};

export default function OfficeDashboardPage() {
  return <OfficePortal />;
}
