import { notFound } from "next/navigation";

import { requireChurchAccess } from "@/lib/church-access";
import { content, type ItemDetail, type ItemInput } from "@/modules/content";
import { EMPTY_ITEM } from "@/modules/content/domain/item";
import { dateToZonedLocal } from "@/shared/kernel/zoned-time";
import { PageHeader } from "@/shared/ui/panel-shell";

import { ItemForm } from "./item-form";

/** Item gravado → valores do formulário (datas na hora local da igreja). */
function toInput(item: ItemDetail, timeZone: string): ItemInput {
  const local = (date: Date | null) => (date ? dateToZonedLocal(date, timeZone) : null);
  return {
    title: item.title,
    summary: item.summary,
    description: item.description,
    location: item.location,
    startsAt: local(item.startsAt),
    endsAt: local(item.endsAt),
    enrollmentOpen: item.enrollmentOpen,
    enrollmentUntil: local(item.enrollmentUntil),
    capacity: item.capacity,
    showInStandby: item.showInStandby,
    theme: item.theme,
    coverMediaId: item.coverMediaId,
    status: item.status,
    sessions: item.sessions,
  };
}

/** Conteúdo das páginas "novo" e "editar" (o mesmo formulário). */
export async function ItemEditorPage({ slug, moduleSlug, id }: { slug: string; moduleSlug: string; id: string | null }) {
  const access = await requireChurchAccess(slug);
  const editor = await content.getItem(access, moduleSlug, id);
  if (!editor) notFound();

  const title = editor.item ? editor.item.title : `Novo em ${editor.module.title}`;
  return (
    <>
      <PageHeader title={title} description={editor.module.title} />
      <ItemForm
        slug={access.tenant.slug}
        moduleSlug={editor.module.slug}
        moduleTitle={editor.module.title}
        id={editor.item?.id ?? null}
        initial={editor.item ? toInput(editor.item, access.tenant.timezone) : EMPTY_ITEM}
        initialCover={editor.item?.cover ?? null}
        canEdit={editor.canEdit}
      />
    </>
  );
}
