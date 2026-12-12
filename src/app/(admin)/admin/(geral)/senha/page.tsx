import type { Metadata } from "next";

import { PageHeader } from "@/shared/ui/panel-shell";

import { ChangePasswordForm } from "./change-password-form";

export const metadata: Metadata = { title: "Alterar senha — Totem Igreja" };

export default function ChangePasswordPage() {
  return (
    <>
      <PageHeader title="Alterar senha" description="Defina uma senha segura para a sua conta." />
      <div className="max-w-lg rounded-card bg-white p-6 shadow-sm sm:p-8">
        <ChangePasswordForm />
      </div>
    </>
  );
}
