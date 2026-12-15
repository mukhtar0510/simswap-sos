import type { Metadata } from "next";
import { OfficeLogin } from "@/components/office/OfficeLogin";

export const metadata: Metadata = {
  title: "Staff sign in",
  description: "Sign in to the SIM Office Desk case portal for your network office.",
};

export default function OfficeLoginPage() {
  return <OfficeLogin />;
}
