import type { Metadata } from "next";
import { OfficeDemoStart } from "@/components/office/OfficeDemoStart";

export const metadata: Metadata = {
  title: "Demo desk",
  description: "Try the SIM Office Desk case portal with fictional cases that stay in your browser.",
};

export default function OfficeDemoPage() {
  return <OfficeDemoStart />;
}
