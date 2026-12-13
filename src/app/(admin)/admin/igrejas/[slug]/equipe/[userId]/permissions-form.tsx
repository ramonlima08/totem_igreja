"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { INBOX_MODULE_TYPES, type ModulePermission, type TeamModule } from "@/modules/team/domain/team";
import { Button, buttonClasses } from "@/shared/ui/button";

import { savePermissionsAction } from "../actions";

type Props = { slug: string; userId: string; modules: TeamModule[]; initial: ModulePermission[]; canEdit: boolean };

export function PermissionsForm({ slug, userId, modules, initial, canEdit }: Props) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, ModulePermission>>(() =>
    Object.fromEntries(
      modules.map((module) => [
        module.id,
        initial.find((permission) => permission.moduleId === module.id) ?? { moduleId: module.id, canEditContent: false, canViewInbox: false },
      ]),
    ),
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const back = `/admin/igrejas/${slug}/equipe`;

  const toggle = (moduleId: string, key: "canEditContent" | "canViewInbox") =>
    setValues((current) => ({ ...current, [moduleId]: { ...current[moduleId], [key]: !current[moduleId][key] } }));

  function save() {
    setError(null);
    startTransition(async () => {
      const result = await savePermissionsAction(slug, userId, Object.values(values));
      if (result.ok) router.push(back);
      else setError(result.message);
    });
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        <strong>Editar conteúdo</strong>: alterar cultos, eventos e os demais itens do módulo.{" "}
        <strong>Caixa de entrada</strong>: ver e atender o que chega pelo totem nesse módulo. O menu do totem e a equipe
        ficam só com os administradores.
      </p>
      <div className="overflow-hidden rounded-card bg-white shadow-sm ring-1 ring-brand-100/60">
        <table className="w-full text-left text-sm">
          <thead className="bg-brand-50 text-brand-800">
            <tr>
              <th className="px-4 py-3 font-bold">Módulo</th>
              <th className="px-4 py-3 text-center font-bold">Editar conteúdo</th>
              <th className="px-4 py-3 text-center font-bold">Caixa de entrada</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-100/60">
            {modules.map((module) => {
              const hasInbox = INBOX_MODULE_TYPES.includes(module.moduleType);
              return (
                <tr key={module.id}>
                  <th scope="row" className="px-4 py-3 font-semibold text-brand-900">
                    {module.title}
                  </th>
                  <td className="px-4 py-3 text-center">
                    <input
                      type="checkbox"
                      aria-label={`Editar conteúdo de ${module.title}`}
                      className="size-5 accent-brand-500"
                      checked={values[module.id].canEditContent}
                      disabled={!canEdit || pending}
                      onChange={() => toggle(module.id, "canEditContent")}
                    />
                  </td>
                  <td className="px-4 py-3 text-center">
                    {hasInbox ? (
                      <input
                        type="checkbox"
                        aria-label={`Ver caixa de entrada de ${module.title}`}
                        className="size-5 accent-brand-500"
                        checked={values[module.id].canViewInbox}
                        disabled={!canEdit || pending}
                        onChange={() => toggle(module.id, "canViewInbox")}
                      />
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {error ? (
        <p role="alert" className="text-sm font-medium text-red-600">
          {error}
        </p>
      ) : null}
      <div className="flex gap-2">
        {canEdit ? (
          <Button onClick={save} disabled={pending}>
            {pending ? "Salvando…" : "Salvar permissões"}
          </Button>
        ) : null}
        <Link href={back} className={buttonClasses("ghost")}>
          {canEdit ? "Cancelar" : "Voltar"}
        </Link>
      </div>
    </div>
  );
}
