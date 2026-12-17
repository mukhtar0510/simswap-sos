import type { Metadata } from "next";
import { OfficePortal } from "@/components/office/OfficePortal";

export const metadata: Metadata = {
  title: "Demo desk",
  description: "The SIM Office Desk case portal running on fictional cases stored in your browser.",
  robots: { index: false },
};

export default function OfficeDemoDeskPage() {
  return <OfficePortal demoDesk />;
}
