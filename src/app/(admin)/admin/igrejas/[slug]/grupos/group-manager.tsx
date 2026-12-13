"use client";

import { Clock3, Eye, EyeOff, Home, MapPin, Pencil, Plus, Search, Trash2, UserRound, Users } from "lucide-react";
import { useMemo, useState, useTransition } from "react";

import type { LifeGroupBoard } from "@/modules/content/application/life-groups";
import { LIFE_GROUP_LIMITS, type LifeGroup, type LifeGroupInput } from "@/modules/content/domain/life-group";
import { WEEKDAYS } from "@/shared/kernel/weekdays";
import { Button } from "@/shared/ui/button";

import { deleteGroupAction, saveGroupAction, setGroupActiveAction, type GroupActionResult } from "./actions";

type Editing = { id: string | null; initial: LifeGroupInput } | null;

/** "19:30" → "19h30"; "20:00" → "20h" */
const formatTime = (time: string) => {
  const [hours, minutes] = time.split(":");
  return minutes === "00" ? `${Number(hours)}h` : `${Number(hours)}h${minutes}`;
};

const toInput = (group: LifeGroup): LifeGroupInput => ({
  name: group.name,
  neighborhood: group.neighborhood,
  city: group.city,
  address: group.address,
  weekday: group.weekday,
  startTime: group.startTime,
  audience: group.audience,
  hostName: group.hostName,
  active: group.active,
});

const normalize = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function GroupManager({ slug, board }: { slug: string; board: LifeGroupBoard }) {
  const { groups, options, canEdit } = board;
  const [editing, setEditing] = useState<Editing>(null);
  const [search, setSearch] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [showInactive, setShowInactive] = useState(true);

  const defaultCity = useMemo(() => {
    const counts = new Map<string, number>();
    for (const place of options.neighborhoods) counts.set(place.city, (counts.get(place.city) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  }, [options.neighborhoods]);

  const neighborhoodsInUse = useMemo(
    () => [...new Set(groups.map((group) => group.neighborhood).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [groups],
  );

  const visible = groups.filter((group) => {
    if (!showInactive && !group.active) return false;
    if (neighborhood && group.neighborhood !== neighborhood) return false;
    if (!search.trim()) return true;
    const haystack = normalize([group.name, group.neighborhood, group.hostName, group.address, group.audience].filter(Boolean).join(" "));
    return haystack.includes(normalize(search.trim()));
  });
  const activeCount = groups.filter((group) => group.active).length;

  const startNew = () =>
    setEditing({
      id: null,
      initial: { name: "", neighborhood: null, city: defaultCity, address: null, weekday: 3, startTime: "20:00", audience: null, hostName: null, active: true },
    });

  return (
    <div className="space-y-5">
      {!canEdit ? (
        <p className="rounded-xl bg-accent-50 p-4 text-sm text-accent-800">
          Você pode ver os grupos, mas não tem permissão para alterá-los. Fale com o responsável pela igreja.
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        {canEdit && !editing ? (
          <Button onClick={startNew}>
            <Plus className="size-4" aria-hidden="true" /> Novo grupo
          </Button>
        ) : null}
        <p className="text-sm text-muted">
          {activeCount} de {groups.length} grupo{groups.length === 1 ? "" : "s"} no totem
        </p>
      </div>

      {editing ? (
        <GroupForm
          key={editing.id ?? "novo"}
          slug={slug}
          id={editing.id}
          initial={editing.initial}
          options={options}
          onDone={() => setEditing(null)}
        />
      ) : null}

      {groups.length > 0 ? (
        <div className="grid gap-3 rounded-card bg-white p-4 shadow-sm ring-1 ring-brand-100/60 sm:grid-cols-[1.4fr_1fr_auto]">
          <label className="relative block">
            <span className="sr-only">Buscar</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nome, anfitrião ou endereço"
              className="block w-full rounded-xl border-0 bg-white py-2.5 pr-3 pl-9 ring-1 ring-brand-100"
            />
          </label>
          <select
            aria-label="Bairro"
            value={neighborhood}
            onChange={(event) => setNeighborhood(event.target.value)}
            className="block w-full rounded-xl border-0 bg-white px-3 py-2.5 ring-1 ring-brand-100"
          >
            <option value="">Todos os bairros</option>
            {neighborhoodsInUse.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm font-semibold text-brand-900">
            <input type="checkbox" className="size-5 accent-brand-500" checked={showInactive} onChange={(event) => setShowInactive(event.target.checked)} />
            Mostrar desativados
          </label>
        </div>
      ) : null}

      {groups.length === 0 ? (
        <p className="rounded-card bg-white p-10 text-center text-muted">Nenhum grupo cadastrado ainda.</p>
      ) : visible.length === 0 ? (
        <p className="rounded-card bg-white p-10 text-center text-muted">Nenhum grupo com esses filtros.</p>
      ) : (
        <ul className="grid gap-3 xl:grid-cols-2">
          {visible.map((group) => (
            <GroupCard
              key={group.id}
              slug={slug}
              group={group}
              canEdit={canEdit}
              onEdit={() => {
                setEditing({ id: group.id, initial: toInput(group) });
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function GroupCard({ slug, group, canEdit, onEdit }: { slug: string; group: LifeGroup; canEdit: boolean; onEdit: () => void }) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<GroupActionResult>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.message);
      else setConfirming(false);
    });
  }

  return (
    <li className={`rounded-card bg-white p-5 shadow-sm ring-1 ring-brand-100/60 ${group.active ? "" : "opacity-70"} ${pending ? "animate-pulse" : ""}`}>
      <div className="flex flex-wrap items-start gap-2">
        <p className="min-w-0 flex-1 text-lg font-bold text-brand-900">{group.name}</p>
        {group.audience ? <span className="rounded-full bg-accent-50 px-2.5 py-0.5 text-xs font-bold text-accent-800">{group.audience}</span> : null}
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
            group.active ? "bg-brand-50 text-brand-700" : "bg-surface text-muted"
          }`}
        >
          {group.active ? <Eye className="size-3.5" aria-hidden="true" /> : <EyeOff className="size-3.5" aria-hidden="true" />}
          {group.active ? "No totem" : "Desativado"}
        </span>
      </div>
      <ul className="mt-3 space-y-1 text-sm text-ink/80">
        <li className="flex items-start gap-2">
          <Clock3 className="mt-0.5 size-4 shrink-0 text-brand-500" aria-hidden="true" />
          {WEEKDAYS[group.weekday]}, {formatTime(group.startTime)}
        </li>
        {group.neighborhood ? (
          <li className="flex items-start gap-2">
            <MapPin className="mt-0.5 size-4 shrink-0 text-brand-500" aria-hidden="true" />
            {group.neighborhood}
            {group.city ? ` · ${group.city}` : ""}
          </li>
        ) : null}
        {group.address ? (
          <li className="flex items-start gap-2">
            <Home className="mt-0.5 size-4 shrink-0 text-brand-500" aria-hidden="true" /> {group.address}
          </li>
        ) : null}
        {group.hostName ? (
          <li className="flex items-start gap-2">
            <UserRound className="mt-0.5 size-4 shrink-0 text-brand-500" aria-hidden="true" /> {group.hostName}
          </li>
        ) : null}
        {group.interested !== null && group.interested > 0 ? (
          <li className="flex items-start gap-2 font-semibold text-accent-700">
            <Users className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {group.interested} pedido{group.interested === 1 ? "" : "s"} para participar
          </li>
        ) : null}
      </ul>

      {canEdit ? (
        confirming ? (
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl bg-red-50 p-3 text-sm">
            <span className="flex-1 font-semibold text-red-800">Excluir “{group.name}”? Não dá para desfazer.</span>
            <Button variant="ghost" onClick={() => setConfirming(false)} disabled={pending}>
              Cancelar
            </Button>
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => deleteGroupAction(slug, group.id))}
              className="inline-flex min-h-11 items-center rounded-xl bg-red-600 px-4 font-semibold text-white disabled:opacity-60"
            >
              Excluir
            </button>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-brand-100/60 pt-3">
            <Button variant="secondary" onClick={onEdit} disabled={pending}>
              <Pencil className="size-4" aria-hidden="true" /> Editar
            </Button>
            <Button variant="secondary" disabled={pending} onClick={() => run(() => setGroupActiveAction(slug, group.id, !group.active))}>
              {group.active ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
              {group.active ? "Desativar" : "Ativar"}
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(true)} disabled={pending} className="ml-auto text-red-600 hover:text-red-700">
              <Trash2 className="size-4" aria-hidden="true" /> Excluir
            </Button>
          </div>
        )
      ) : null}

      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-red-600">
          {error}
        </p>
      ) : null}
    </li>
  );
}

function GroupForm({
  slug,
  id,
  initial,
  options,
  onDone,
}: {
  slug: string;
  id: string | null;
  initial: LifeGroupInput;
  options: LifeGroupBoard["options"];
  onDone: () => void;
}) {
  const [values, setValues] = useState<LifeGroupInput>(initial);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const set = <K extends keyof LifeGroupInput>(key: K, value: LifeGroupInput[K]) => setValues((current) => ({ ...current, [key]: value }));
  const control = (field: string) =>
    `block w-full rounded-xl border-0 bg-white px-4 py-2.5 text-ink ring-1 ring-inset focus:ring-2 focus:ring-brand-500 focus:outline-none ${
      error?.field === field ? "ring-red-400" : "ring-brand-100"
    }`;
  const fieldError = (field: string) =>
    error?.field === field ? <span className="block text-sm font-normal text-red-600">{error.message}</span> : null;
  const optional = <span className="font-normal text-muted">(opcional)</span>;

  function chooseNeighborhood(name: string) {
    const known = options.neighborhoods.find((place) => place.name.toLowerCase() === name.trim().toLowerCase());
    setValues((current) => ({ ...current, neighborhood: name || null, city: known ? known.city : current.city }));
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await saveGroupAction(slug, id, values);
      if (result.ok) onDone();
      else setError({ message: result.message, field: result.field });
    });
  }

  return (
    <form onSubmit={submit} noValidate className="rounded-card bg-white p-6 shadow-sm ring-2 ring-brand-200">
      <p className="mb-4 text-lg font-extrabold text-brand-800">{id ? "Editar grupo" : "Novo grupo"}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm font-semibold text-brand-900 sm:col-span-2">
          Nome do grupo
          <input
            className={control("name")}
            value={values.name}
            maxLength={LIFE_GROUP_LIMITS.name}
            placeholder="Ex.: GVV Icaraí"
            onChange={(event) => set("name", event.target.value)}
            autoFocus
          />
          {fieldError("name")}
        </label>
        <label className="space-y-1 text-sm font-semibold text-brand-900">
          Dia da semana
          <select className={control("weekday")} value={values.weekday} onChange={(event) => set("weekday", Number(event.target.value))}>
            {WEEKDAYS.map((label, weekday) => (
              <option key={label} value={weekday}>
                {label}
              </option>
            ))}
          </select>
          {fieldError("weekday")}
        </label>
        <label className="space-y-1 text-sm font-semibold text-brand-900">
          Horário
          <input type="time" className={control("startTime")} value={values.startTime} onChange={(event) => set("startTime", event.target.value)} />
          {fieldError("startTime")}
        </label>
        <label className="space-y-1 text-sm font-semibold text-brand-900">
          Bairro {optional}
          <input
            className={control("neighborhood")}
            list="bairros"
            value={values.neighborhood ?? ""}
            maxLength={LIFE_GROUP_LIMITS.neighborhood}
            placeholder="Escolha ou digite um bairro"
            onChange={(event) => chooseNeighborhood(event.target.value)}
          />
          <datalist id="bairros">
            {options.neighborhoods.map((place) => (
              <option key={`${place.city}/${place.name}`} value={place.name}>
                {place.city}
              </option>
            ))}
          </datalist>
          {fieldError("neighborhood")}
        </label>
        <label className="space-y-1 text-sm font-semibold text-brand-900">
          Cidade
          <input
            className={control("city")}
            value={values.city ?? ""}
            maxLength={LIFE_GROUP_LIMITS.city}
            placeholder="Ex.: Niterói"
            onChange={(event) => set("city", event.target.value || null)}
          />
          {fieldError("city")}
        </label>
        <label className="space-y-1 text-sm font-semibold text-brand-900 sm:col-span-2">
          Endereço {optional}
          <input
            className={control("address")}
            value={values.address ?? ""}
            maxLength={LIFE_GROUP_LIMITS.address}
            placeholder="Rua, número — aparece no totem para a pessoa encontrar o grupo"
            onChange={(event) => set("address", event.target.value || null)}
          />
          {fieldError("address")}
        </label>
        <label className="space-y-1 text-sm font-semibold text-brand-900">
          Para quem {optional}
          <input
            className={control("audience")}
            list="publicos"
            value={values.audience ?? ""}
            maxLength={LIFE_GROUP_LIMITS.audience}
            placeholder="Ex.: Jovens, Casais, Todos"
            onChange={(event) => set("audience", event.target.value || null)}
          />
          <datalist id="publicos">
            {options.audiences.map((audience) => (
              <option key={audience} value={audience} />
            ))}
          </datalist>
          {fieldError("audience")}
        </label>
        <label className="space-y-1 text-sm font-semibold text-brand-900">
          Líder / anfitrião {optional}
          <input
            className={control("hostName")}
            value={values.hostName ?? ""}
            maxLength={LIFE_GROUP_LIMITS.hostName}
            placeholder="Ex.: Pr. João e Maria"
            onChange={(event) => set("hostName", event.target.value || null)}
          />
          {fieldError("hostName")}
        </label>
        <label className="flex items-center gap-3 text-sm font-semibold text-brand-900 sm:col-span-2">
          <input type="checkbox" className="size-5 accent-brand-500" checked={values.active} onChange={(event) => set("active", event.target.checked)} />
          Mostrar no totem
        </label>
      </div>

      {error && !error.field ? (
        <p role="alert" className="mt-4 text-sm font-medium text-red-600">
          {error.message}
        </p>
      ) : null}

      <div className="mt-6 flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Salvando…" : id ? "Salvar alterações" : "Adicionar grupo"}
        </Button>
        <Button type="button" variant="ghost" onClick={onDone} disabled={pending}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
