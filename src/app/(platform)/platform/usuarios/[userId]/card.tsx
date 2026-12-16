import type { ReactNode } from "react";

export function Card({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="rounded-card bg-white p-6 shadow-sm ring-1 ring-brand-100/60">
      <h2 className="text-lg font-extrabold text-brand-800">{title}</h2>
      {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function ErrorText({ message }: { message: string | null }) {
  return message ? (
    <p role="alert" className="mt-3 text-sm font-medium text-red-600">
      {message}
    </p>
  ) : null;
}
