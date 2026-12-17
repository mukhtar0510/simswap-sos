import Link from "next/link";
import { Brand } from "@/components/Brand";
import { SiteFooter } from "@/components/SiteFooter";
import { buttonClasses } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="site-header sticky top-0 z-30 border-b border-border">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <Brand />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/login" className={buttonClasses("secondary", "px-4")}>
              Sign in
            </Link>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-4xl flex-1 px-4 pb-16 pt-8 sm:px-6">
        <div className="surface-card rounded-sheet p-5 sm:p-9">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}
