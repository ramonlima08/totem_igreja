import type { Metadata } from "next";
import { Suspense } from "react";

import { BrandMark } from "@/shared/ui/brand-mark";

import { LoginForm } from "./login-form";
import { PasswordChangedNotice } from "./password-changed-notice";

export const metadata: Metadata = { title: "Entrar — Totem Igreja" };

export default function LoginPage() {
  return (
    <main className="grid flex-1 lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-linear-to-br from-brand-800 via-brand-700 to-brand-500 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3">
          <BrandMark />
          <span className="text-lg font-bold tracking-tight">Totem Igreja</span>
        </div>
        <div className="max-w-md">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent-300">Painel administrativo</p>
          <h1 className="mt-4 text-4xl leading-tight font-extrabold">
            Cuide da recepção da sua igreja, mesmo quando ninguém está no balcão.
          </h1>
          <p className="mt-4 text-brand-100">
            Eventos, cultos, visitantes e pedidos de oração num só lugar, direto no totem.
          </p>
        </div>
        <div aria-hidden="true" className="absolute -right-24 -bottom-24 size-96 rounded-full bg-accent-300/15" />
      </section>

      <section className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <BrandMark />
            <span className="text-lg font-bold text-brand-800">Totem Igreja</span>
          </div>
          <h2 className="text-2xl font-extrabold text-brand-800">Entrar</h2>
          <p className="mt-1 mb-8 text-sm text-muted">Use o e-mail e a senha cadastrados pela sua igreja.</p>
          <Suspense fallback={null}>
            <PasswordChangedNotice />
          </Suspense>
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
