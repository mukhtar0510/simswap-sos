"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getOfficeMe } from "@/lib/office/client";

/** Sends signed-in staff to the case desk, everyone else to the staff sign-in page. */
export default function OfficeIndexPage() {
  const router = useRouter();
  useEffect(() => {
    let active = true;
    getOfficeMe()
      .then((me) => {
        if (active) router.replace(me ? "/office/dashboard" : "/office/login");
      })
      .catch(() => {
        if (active) router.replace("/office/login");
      });
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <main id="main" className="of-loading">
      <div className="of-loading-box" role="status">
        <span className="of-spin" aria-hidden>
          ◌
        </span>
        Opening SIM Office Desk…
      </div>
    </main>
  );
}
