"use client";

import { useSearchParams } from "next/navigation";

/** Aviso exibido depois da troca de senha (/login?senha=alterada). */
export function PasswordChangedNotice() {
  const params = useSearchParams();
  if (params.get("senha") !== "alterada") return null;
  return (
    <p role="status" className="mb-6 rounded-xl bg-brand-50 p-4 text-sm font-semibold text-brand-800">
      Senha alterada com sucesso. Entre com a nova senha.
    </p>
  );
}
