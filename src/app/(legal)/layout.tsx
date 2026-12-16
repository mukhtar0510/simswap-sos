import Link from "next/link";
import { Brand } from "@/components/Brand";
import { SiteFooter } from "@/components/SiteFooter";
import { buttonClasses } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 px-4 pt-3 sm:px-6">
        <div className="site-header glass-strong mx-auto flex w-full max-w-4xl items-center justify-between rounded-sheet px-4 py-2 shadow-menu">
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
        <div className="glass-strong animate-rise rounded-sheet p-6 shadow-card sm:p-9">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}
