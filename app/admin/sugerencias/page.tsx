import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const PAGE_SIZE = 30;

async function markReviewed(formData: FormData) {
  "use server";
  const session = await getSession();
  if (!session?.user || session.user.role !== "ADMIN") throw new Error("No autorizado");
  const id = formData.get("id");
  if (typeof id !== "string" || !id || id.length > 100) return;
  await prisma.suggestion.updateMany({ where: { id, reviewedAt: null }, data: { reviewedAt: new Date() } });
  revalidatePath("/admin/sugerencias");
}

export default async function AdminSuggestionsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "ADMIN") redirect("/planner");

  const { page: raw } = await searchParams;
  const requested = Number(raw ?? 1);
  const [total, unread] = await Promise.all([
    prisma.suggestion.count(),
    prisma.suggestion.count({ where: { reviewedAt: null } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Number.isSafeInteger(requested) ? Math.min(pages, Math.max(1, requested)) : 1;
  const suggestions = await prisma.suggestion.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    include: { user: { select: { name: true, email: true } } },
  });

  const dateFormat = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Mexico_City" });

  return (
    <>
      <div className="page-header">
        <span className="eyebrow">Administración</span>
        <h1>Buzón de sugerencias</h1>
        <p>{total} recibidas · {unread} pendientes de revisión.</p>
      </div>
      {suggestions.length === 0 && <section className="card"><p>Aún no hay sugerencias.</p></section>}
      {suggestions.map((suggestion) => (
        <article className="card" key={suggestion.id} style={{ marginBottom: 12 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ overflowWrap: "anywhere" }}>
              <strong>{suggestion.user.name || suggestion.user.email || "Usuario"}</strong>
              <p className="hint">{suggestion.user.email} · {dateFormat.format(suggestion.createdAt)}</p>
            </div>
            <span className="badge">{suggestion.reviewedAt ? "Revisada" : "Pendiente"}</span>
          </div>
          <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: "16px 0" }}>{suggestion.message}</p>
          {!suggestion.reviewedAt && (
            <form action={markReviewed}>
              <input type="hidden" name="id" value={suggestion.id} />
              <button className="button secondary" type="submit">Marcar como revisada</button>
            </form>
          )}
        </article>
      ))}
      {pages > 1 && (
        <nav aria-label="Paginación de sugerencias" style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          {page > 1 && <Link className="button secondary" href={{ pathname: "/admin/sugerencias", query: { page: page - 1 } }}>Anterior</Link>}
          <span>Página {page} de {pages}</span>
          {page < pages && <Link className="button secondary" href={{ pathname: "/admin/sugerencias", query: { page: page + 1 } }}>Siguiente</Link>}
        </nav>
      )}
    </>
  );
}
