export function AuthHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div>
      <h1 className="text-xl font-semibold tracking-tight text-text sm:text-2xl">{title}</h1>
      {children && <p className="mt-1.5 text-sm leading-6 text-text-muted">{children}</p>}
    </div>
  );
}

export function FormError({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-control border border-danger-border bg-danger-soft px-3 py-2 text-sm text-danger">
      {children}
    </p>
  );
}

export function FormNotice({ children }: { children: React.ReactNode }) {
  return (
    <p role="status" className="rounded-control border border-success-border bg-success-soft px-3 py-2 text-sm text-success">
      {children}
    </p>
  );
}
