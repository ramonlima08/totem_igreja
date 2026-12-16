"use client";

import { useState, useTransition } from "react";

import { Button } from "@/shared/ui/button";

import { resetPasswordAction, setSuperAdminAction, setUserDisabledAction, type UserActionResult } from "../actions";
import { TemporaryPassword } from "../temporary-password";
import { Card, ErrorText } from "./card";

type Props = { userId: string; email: string; isSelf: boolean; isSuperAdmin: boolean; disabled: boolean };
type Confirm = "super" | "disable" | "password" | null;

export function AccessPanel({ userId, email, isSelf, isSuperAdmin, disabled }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [password, setPassword] = useState<string | null>(null);

  function run(action: () => Promise<UserActionResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      setConfirm(null);
      if (!result.ok) setError(result.message);
      else if (result.temporaryPassword) setPassword(result.temporaryPassword);
    });
  }

  return (
    <Card title="Acesso" description="Super admin, senha e situação da conta.">
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div className="rounded-xl bg-surface/60 p-4">
          <dt className="font-semibold text-brand-900">Super admin</dt>
          <dd className="text-muted">{isSuperAdmin ? "Sim: acessa a plataforma e todas as igrejas." : "Não: acessa só as igrejas abaixo."}</dd>
        </div>
        <div className="rounded-xl bg-surface/60 p-4">
          <dt className="font-semibold text-brand-900">Situação</dt>
          <dd className={disabled ? "font-semibold text-red-700" : "text-muted"}>
            {disabled ? "Desativada: não consegue entrar." : "Ativa"}
          </dd>
        </div>
      </dl>

      {isSelf ? (
        <p className="mt-4 text-sm text-muted">
          Esta é a sua conta. Para mudar o seu acesso, peça para outro super admin. Para trocar a senha, use “Alterar senha” no menu.
        </p>
      ) : confirm ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-accent-50 p-3 text-sm ring-1 ring-accent-200">
          <span className="flex-1 font-semibold text-accent-900">{CONFIRM_TEXT[confirm](isSuperAdmin, disabled)}</span>
          <Button variant="ghost" onClick={() => setConfirm(null)} disabled={pending}>
            Cancelar
          </Button>
          <Button
            disabled={pending}
            onClick={() =>
              run(() =>
                confirm === "super"
                  ? setSuperAdminAction(userId, !isSuperAdmin)
                  : confirm === "disable"
                    ? setUserDisabledAction(userId, !disabled)
                    : resetPasswordAction(userId),
              )
            }
          >
            {pending ? "Aguarde…" : "Confirmar"}
          </Button>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setConfirm("super")}>
            {isSuperAdmin ? "Tirar super admin" : "Tornar super admin"}
          </Button>
          <Button variant="secondary" onClick={() => setConfirm("password")}>
            Redefinir senha
          </Button>
          <Button variant="secondary" onClick={() => setConfirm("disable")} className={disabled ? "" : "text-red-700"}>
            {disabled ? "Reativar conta" : "Desativar conta"}
          </Button>
        </div>
      )}

      <ErrorText message={error} />
      {password ? (
        <div className="mt-4">
          <TemporaryPassword title={`Nova senha provisória de ${email}`} password={password} />
        </div>
      ) : null}
    </Card>
  );
}

const CONFIRM_TEXT: Record<Exclude<Confirm, null>, (isSuperAdmin: boolean, disabled: boolean) => string> = {
  super: (isSuperAdmin) =>
    isSuperAdmin ? "Tirar o acesso de super admin desta pessoa?" : "Dar acesso total à plataforma e a todas as igrejas?",
  disable: (_, disabled) =>
    disabled ? "Reativar a conta? A pessoa volta a entrar com a senha atual." : "Desativar a conta? A pessoa sai do painel na hora e não consegue mais entrar.",
  password: () => "Gerar uma senha provisória nova? A senha atual deixa de valer e a pessoa sai do painel.",
};
