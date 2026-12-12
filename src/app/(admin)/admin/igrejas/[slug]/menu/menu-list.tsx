"use client";

import { ChevronDown, ChevronUp, Eye, EyeOff, Pencil } from "lucide-react";
import { useState, useTransition } from "react";

import { MENU_SUBTITLE_MAX, MENU_TITLE_MAX, MODULE_TYPE_LABEL, type MenuModule } from "@/modules/content/domain/menu";
import { Button } from "@/shared/ui/button";
import { ModuleIcon } from "@/shared/ui/icons";

import { moveModule, renameModule, setModuleVisibility, type MenuActionResult } from "./actions";

type Props = { slug: string; modules: MenuModule[]; canEdit: boolean };

export function MenuList({ slug, modules, canEdit }: Props) {
  const visible = modules.filter((module) => module.enabled).length;

  return (
    <div className="space-y-4">
      {!canEdit ? (
        <p className="rounded-xl bg-accent-50 p-4 text-sm text-accent-800">
          Você pode ver o menu, mas só o responsável e os administradores da igreja podem alterá-lo.
        </p>
      ) : null}
      <p className="text-sm text-muted">
        {visible} de {modules.length} módulos aparecem no totem. Módulos ocultos continuam guardados e podem voltar a qualquer momento.
      </p>
      <ol className="space-y-3">
        {modules.map((module, index) => (
          <MenuRow
            key={module.id}
            slug={slug}
            module={module}
            index={index}
            isFirst={index === 0}
            isLast={index === modules.length - 1}
            canEdit={canEdit}
          />
        ))}
      </ol>
    </div>
  );
}

type RowProps = { slug: string; module: MenuModule; index: number; isFirst: boolean; isLast: boolean; canEdit: boolean };

function MenuRow({ slug, module, index, isFirst, isLast, canEdit }: RowProps) {
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<MenuActionResult>, onSuccess?: () => void) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result.ok) onSuccess?.();
      else setError(result.message);
    });
  }

  return (
    <li
      className={`rounded-card bg-white p-4 shadow-sm ring-1 transition sm:p-5 ${
        module.enabled ? "ring-brand-100/60" : "opacity-70 ring-brand-100/40"
      } ${pending ? "animate-pulse" : ""}`}
    >
      <div className="flex items-center gap-3 sm:gap-4">
        {canEdit ? (
          <div className="flex flex-col">
            <IconButton label="Subir" disabled={isFirst || pending} onClick={() => run(() => moveModule(slug, module.id, "up"))}>
              <ChevronUp className="size-5" />
            </IconButton>
            <IconButton label="Descer" disabled={isLast || pending} onClick={() => run(() => moveModule(slug, module.id, "down"))}>
              <ChevronDown className="size-5" />
            </IconButton>
          </div>
        ) : (
          <span className="w-6 text-center text-sm font-bold text-muted">{index + 1}</span>
        )}

        <span
          className={`inline-flex size-12 shrink-0 items-center justify-center rounded-2xl ${
            module.enabled ? "bg-brand-50 text-brand-600" : "bg-surface text-muted"
          }`}
        >
          <ModuleIcon name={module.icon} className="size-6" />
        </span>

        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2">
            <span className="truncate font-bold text-brand-900">{module.title}</span>
            <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-muted">{MODULE_TYPE_LABEL[module.moduleType]}</span>
          </p>
          <p className="truncate text-sm text-muted">{module.subtitle || "Sem descrição"}</p>
        </div>

        {canEdit ? (
          <div className="flex shrink-0 items-center gap-2">
            <IconButton label="Editar nome e descrição" disabled={pending} onClick={() => setEditing((value) => !value)}>
              <Pencil className="size-4" />
            </IconButton>
            <button
              type="button"
              role="switch"
              aria-checked={module.enabled}
              aria-label={module.enabled ? `Ocultar ${module.title} do totem` : `Mostrar ${module.title} no totem`}
              disabled={pending}
              onClick={() => run(() => setModuleVisibility(slug, module.id, !module.enabled))}
              className={`inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-xs font-bold transition disabled:opacity-60 ${
                module.enabled ? "bg-brand-500 text-white" : "bg-surface text-muted ring-1 ring-brand-100"
              }`}
            >
              {module.enabled ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
              <span className="hidden sm:inline">{module.enabled ? "No totem" : "Oculto"}</span>
            </button>
          </div>
        ) : (
          <span className={`text-xs font-bold ${module.enabled ? "text-brand-600" : "text-muted"}`}>
            {module.enabled ? "No totem" : "Oculto"}
          </span>
        )}
      </div>

      {editing ? (
        <RenameForm
          module={module}
          pending={pending}
          onCancel={() => {
            setEditing(false);
            setError(null);
          }}
          onSave={(title, subtitle) => run(() => renameModule(slug, module.id, title, subtitle), () => setEditing(false))}
        />
      ) : null}

      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-red-600">
          {error}
        </p>
      ) : null}
    </li>
  );
}

function RenameForm({
  module,
  pending,
  onCancel,
  onSave,
}: {
  module: MenuModule;
  pending: boolean;
  onCancel: () => void;
  onSave: (title: string, subtitle: string) => void;
}) {
  const [title, setTitle] = useState(module.title);
  const [subtitle, setSubtitle] = useState(module.subtitle ?? "");
  const control =
    "block w-full rounded-xl border-0 bg-white px-4 py-2.5 text-ink ring-1 ring-inset ring-brand-100 focus:ring-2 focus:ring-brand-500 focus:outline-none";

  return (
    <form
      className="mt-4 grid gap-3 border-t border-brand-100/60 pt-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        onSave(title, subtitle);
      }}
    >
      <label className="space-y-1 text-sm font-semibold text-brand-900">
        Nome no totem
        <input className={control} value={title} maxLength={MENU_TITLE_MAX} onChange={(event) => setTitle(event.target.value)} required />
      </label>
      <label className="space-y-1 text-sm font-semibold text-brand-900">
        Descrição
        <input className={control} value={subtitle} maxLength={MENU_SUBTITLE_MAX} onChange={(event) => setSubtitle(event.target.value)} />
      </label>
      <div className="flex gap-2">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          Salvar
        </Button>
      </div>
    </form>
  );
}

function IconButton({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex size-8 items-center justify-center rounded-lg text-brand-600 transition hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-30"
    >
      {children}
    </button>
  );
}
