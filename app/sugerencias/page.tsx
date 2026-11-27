import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TeacherShell } from "@/components/teacher-shell";
import { SuggestionForm } from "@/components/suggestion-form";
import { getSession } from "@/lib/auth";

export const runtime = "nodejs";
export const metadata: Metadata = { title: "Buzón de sugerencias — Planeaciones" };

export default async function SuggestionsPage() {
  const session = await getSession();
  if (!session?.user?.id) redirect("/login");

  return (
    <TeacherShell>
      <div className="page-inner">
        <div className="page-header">
          <span className="eyebrow">Tu opinión cuenta</span>
          <h1>Buzón de sugerencias</h1>
          <p>Comparte tus ideas para mejorar Planeaciones. Disponible para todos los usuarios, sin importar tu membresía.</p>
        </div>
        <SuggestionForm />
      </div>
    </TeacherShell>
  );
}
