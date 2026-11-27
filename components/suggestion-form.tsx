"use client";

import { useRef, useState, type FormEvent } from "react";
import { Send } from "lucide-react";

export function SuggestionForm() {
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const pending = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || !message.trim() || message.length > 3000) return;
    pending.current = true;
    setSending(true);
    setError("");
    setSuccess(false);
    try {
      const response = await fetch("/api/sugerencias", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "No se pudo enviar tu sugerencia.");
        return;
      }
      setMessage("");
      setSuccess(true);
    } catch {
      setError("No se pudo conectar. Tu texto se conserva; intenta de nuevo.");
    } finally {
      pending.current = false;
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} className="card" style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: 680 }}>
      <label className="field">
        <span>Tu sugerencia</span>
        <textarea
          required
          rows={7}
          maxLength={3000}
          value={message}
          disabled={sending}
          aria-describedby="suggestion-hint"
          onChange={(event) => { setMessage(event.target.value); setSuccess(false); setError(""); }}
          placeholder="¿Qué te gustaría mejorar en Planeaciones?"
        />
      </label>
      <p className="hint" id="suggestion-hint">
        {message.length}/3000 caracteres. Tu mensaje y tu cuenta serán visibles solo para administración.
        Evita incluir datos personales de estudiantes.
      </p>
      {error && <p className="alert" role="alert">{error}</p>}
      {success && <p role="status">Gracias. Tu sugerencia fue recibida correctamente.</p>}
      <button type="submit" className="button primary" disabled={sending || !message.trim()} style={{ alignSelf: "flex-start" }}>
        <Send size={16} /> {sending ? "Enviando…" : "Enviar sugerencia"}
      </button>
    </form>
  );
}
