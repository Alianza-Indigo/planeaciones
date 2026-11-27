import { beforeEach, describe, expect, it, vi } from "vitest";

const { getSession, create } = vi.hoisted(() => ({ getSession: vi.fn(), create: vi.fn() }));
vi.mock("@/lib/auth", () => ({ getSession }));
vi.mock("@/lib/db", () => ({ prisma: { suggestion: { create } } }));

import { POST } from "@/app/api/sugerencias/route";

function call(body: unknown) {
  return POST(new Request("http://localhost/api/sugerencias", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  }));
}

beforeEach(() => {
  vi.resetAllMocks();
  getSession.mockResolvedValue({ user: { id: "u1", role: "USER" } });
  create.mockResolvedValue({ id: "s1" });
});

describe("Buzón de sugerencias", () => {
  it("permite usuarios sin requerir membresía ni perfil", async () => {
    expect((await call({ message: "  Mejorar materiales  " })).status).toBe(201);
    expect(create).toHaveBeenCalledWith({ data: { userId: "u1", message: "Mejorar materiales" } });
  });
  it("rechaza solicitudes sin sesión", async () => {
    getSession.mockResolvedValue(null);
    expect((await call({ message: "Hola" })).status).toBe(401);
    expect(create).not.toHaveBeenCalled();
  });
  it.each(["", "   ", "a".repeat(3001), null])("rechaza mensajes inválidos", async (message) => {
    expect((await call({ message })).status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });
  it("impide suplantar al usuario", async () => {
    expect((await call({ message: "Hola", userId: "otro" })).status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });
  it("no confirma un envío que no se guardó", async () => {
    create.mockRejectedValue(new Error("db"));
    expect((await call({ message: "Hola" })).status).toBe(500);
  });
});
