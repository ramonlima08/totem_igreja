import { requireChurchAccess } from "@/lib/church-access";
import { inbox } from "@/modules/inbox";
import { parseInboxFilter } from "@/modules/inbox/domain/inbox";

/** Planilha CSV com as mensagens do filtro atual da caixa de entrada. */
export async function GET(request: Request, { params }: RouteContext<"/admin/igrejas/[slug]/caixa-de-entrada/exportar">) {
  const { slug } = await params;
  const access = await requireChurchAccess(slug);
  const filter = parseInboxFilter(Object.fromEntries(new URL(request.url).searchParams));
  const csv = await inbox.exportInbox(access, filter);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: access.tenant.timezone }).format(new Date());

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="caixa-de-entrada-${access.tenant.slug}-${today}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
