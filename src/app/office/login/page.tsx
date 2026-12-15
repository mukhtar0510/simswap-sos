import type { Metadata } from "next";
import { OfficeLogin } from "@/components/office/OfficeLogin";

export const metadata: Metadata = {
  title: "SIM office staff sign in",
  description: "Prototype sign-in for SIM office staff: choose a network office and open its case queue.",
};

export default function OfficeLoginPage() {
  return <OfficeLogin />;
}
