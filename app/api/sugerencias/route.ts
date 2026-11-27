import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

const schema = z.object({ message: z.string().trim().min(1).max(3000) }).strict();

export async function POST(request: Request) {
  const session = await getSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Inicia sesión para enviar una sugerencia." }, { status: 401 });
  }
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return NextResponse.json({ error: "Formato inválido." }, { status: 415 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Escribe una sugerencia de entre 1 y 3000 caracteres." }, { status: 400 });
  }
  try {
    await prisma.suggestion.create({
      data: { userId: session.user.id, message: parsed.data.message },
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "No se pudo guardar la sugerencia. Intenta de nuevo." }, { status: 500 });
  }
}
