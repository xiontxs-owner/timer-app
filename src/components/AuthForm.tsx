"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

type Mode = "login" | "register";

type AuthFormProps = {
  mode: Mode;
  nextPath?: string;
};

export function AuthForm({ mode, nextPath = "/timers" }: AuthFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isRegister = mode === "register";

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        isRegister ? "/api/auth/register" : "/api/auth/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            isRegister ? { name, email, password } : { email, password }
          ),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Fallo en la operación");
        return;
      }

      router.push(nextPath);
      router.refresh();
    } catch {
      setError("Sin enlace al centro de mando");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md fade-in">
      <div className="card p-6 sm:p-8">
        <div className="mb-6 text-center">
          <div className="icon-plate mx-auto mb-4 h-16 w-16 text-2xl">⏱</div>
          <p className="eyebrow mb-2 justify-center">
            {isRegister ? "Reclutamiento" : "Autenticación"}
          </p>
          <h1 className="heading-mecha text-2xl sm:text-3xl">
            {isRegister ? "Unirse a la flota" : "Acceso de operador"}
          </h1>
          <p className="mt-2 text-sm text-muted sm:text-base">
            {isRegister
              ? "Registra tu unidad y forja protocolos de combate cronometrados."
              : "Identifícate para recuperar tus misiones y protocolos."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister ? (
            <div className="field">
              <label className="label" htmlFor="name">
                Indicativo
              </label>
              <input
                id="name"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Tu indicativo"
                autoComplete="name"
                required
              />
            </div>
          ) : null}

          <div className="field">
            <label className="label" htmlFor="email">
              Canal de correo
            </label>
            <input
              id="email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="operador@comando.com"
              autoComplete="email"
              required
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="password">
              Clave de acceso
            </label>
            <input
              id="password"
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={
                isRegister ? "Mínimo 6 caracteres" : "Tu clave de acceso"
              }
              autoComplete={isRegister ? "new-password" : "current-password"}
              minLength={isRegister ? 6 : 1}
              required
            />
          </div>

          {error ? <div className="alert-error">{error}</div> : null}

          <button
            type="submit"
            className="btn btn-primary btn-lg w-full"
            disabled={loading}
          >
            {loading
              ? isRegister
                ? "Enrolando…"
                : "Autenticando…"
              : isRegister
                ? "Enrolarme"
                : "Entrar al hangar"}
          </button>
        </form>

        <hr className="divider-mecha my-6" />

        <p className="text-center text-sm text-muted">
          {isRegister ? "¿Ya formas parte de la flota?" : "¿Primera misión?"}{" "}
          <Link
            href={isRegister ? "/login" : "/register"}
            className="font-bold uppercase tracking-wide text-metal hover:text-foreground"
          >
            {isRegister ? "Acceso de operador" : "Unirse a la flota"}
          </Link>
        </p>
      </div>
    </div>
  );
}
