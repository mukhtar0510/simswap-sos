/**
 * SIM office catalogue for the staff portal prototype.
 * Logos in /public/offices belong to their owners and are used here for identification only.
 * Demo branches and staff accounts are fictional.
 */

export type ProviderId = "mtn" | "airtel" | "glo" | "9mobile";

export interface OfficeBranch {
  id: string;
  name: string;
  city: string;
}

export interface OfficeProvider {
  id: ProviderId;
  name: string;
  shortName: string;
  logo: string;
  brandColor: string;
  branches: OfficeBranch[];
}

export const OFFICE_PROVIDERS: OfficeProvider[] = [
  {
    id: "mtn",
    name: "MTN Nigeria",
    shortName: "MTN",
    logo: "/offices/mtn.svg",
    brandColor: "#ffcb05",
    branches: [
      { id: "mtn-ikeja", name: "Ikeja Service Centre", city: "Lagos" },
      { id: "mtn-wuse", name: "Wuse II Service Centre", city: "Abuja" },
      { id: "mtn-ph", name: "GRA Service Centre", city: "Port Harcourt" },
    ],
  },
  {
    id: "airtel",
    name: "Airtel Nigeria",
    shortName: "Airtel",
    logo: "/offices/airtel.svg",
    brandColor: "#e40000",
    branches: [
      { id: "airtel-opevi", name: "Opebi Experience Centre", city: "Lagos" },
      { id: "airtel-kano", name: "Kano Service Centre", city: "Kano" },
      { id: "airtel-ibadan", name: "Ibadan Service Centre", city: "Ibadan" },
    ],
  },
  {
    id: "glo",
    name: "Globacom (Glo)",
    shortName: "Glo",
    logo: "/offices/glo.svg",
    brandColor: "#45b649",
    branches: [
      { id: "glo-adeola", name: "Adeola Odeku Shop", city: "Lagos" },
      { id: "glo-abuja", name: "Abuja Central Shop", city: "Abuja" },
      { id: "glo-asaba", name: "Asaba Shop", city: "Asaba" },
    ],
  },
  {
    id: "9mobile",
    name: "9mobile",
    shortName: "9mobile",
    logo: "/offices/9mobile.svg",
    brandColor: "#00a651",
    branches: [
      { id: "9mobile-lekki", name: "Lekki Experience Centre", city: "Lagos" },
      { id: "9mobile-ibadan", name: "Ibadan Service Centre", city: "Ibadan" },
      { id: "9mobile-ph", name: "Port Harcourt Service Centre", city: "Port Harcourt" },
    ],
  },
];

export function getProvider(id: string | null | undefined): OfficeProvider | null {
  return OFFICE_PROVIDERS.find((p) => p.id === id) ?? null;
}

export function getBranch(provider: OfficeProvider, branchId: string | null | undefined): OfficeBranch | null {
  return provider.branches.find((b) => b.id === branchId) ?? null;
}
