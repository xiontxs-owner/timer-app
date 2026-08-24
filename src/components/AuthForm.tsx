"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "register";

type AuthFormProps = {
  mode: Mode;
  nextPath?: string;
};

function authErrorMessage(message: string, mode: Mode) {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login")) {
    return "Credenciales de acceso denegadas";
  }
  if (lower.includes("already registered")) {
    return "Ese canal de correo ya está enrolado";
  }
  if (lower.includes("email not confirmed")) {
    return "Confirma tu correo para acceder";
  }
  if (lower.includes("provider is not enabled") || lower.includes("unsupported provider")) {
    return "Ese canal de acceso no está habilitado todavía";
  }
  if (lower.includes("password")) {
    return mode === "register"
      ? "La clave debe tener al menos 6 caracteres"
      : "Credenciales de acceso denegadas";
  }
  return mode === "register"
    ? "Fallo en el reclutamiento"
    : "Fallo en la autenticación de operador";
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        fill="currentColor"
        d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.727-8.835L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77z"
      />
    </svg>
  );
}

export function AuthForm({ mode, nextPath = "/timers" }: AuthFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"google" | "x" | null>(null);

  const isRegister = mode === "register";
  const busy = loading || oauthLoading !== null;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);

    const supabase = createClient();

    try {
      if (isRegister) {
        const origin = window.location.origin;
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { name },
            emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
          },
        });

        if (signUpError) {
          setError(authErrorMessage(signUpError.message, mode));
          return;
        }

        // Crea la fila Prisma User con el mismo UUID de Supabase (si ya hay sesión).
        if (data.session) {
          await fetch("/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name }),
          });
        }

        // Si Confirm email está activo, no hay sesión hasta que el usuario confirme.
        if (!data.session) {
          setInfo(
            "Revisa tu correo para confirmar la cuenta. Después podrás entrar al hangar."
          );
          return;
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (signInError) {
          setError(authErrorMessage(signInError.message, mode));
          return;
        }

        await fetch("/api/auth/login", { method: "POST" });
      }

      router.push(nextPath);
      router.refresh();
    } catch {
      setError("Sin enlace al centro de mando");
    } finally {
      setLoading(false);
    }
  }

  async function handleOAuth(provider: "google" | "x") {
    setError("");
    setInfo("");
    setOauthLoading(provider);

    try {
      const supabase = createClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (oauthError) {
        setError(authErrorMessage(oauthError.message, mode));
        setOauthLoading(null);
      }
    } catch {
      setError("Sin enlace al centro de mando");
      setOauthLoading(null);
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
          {info ? (
            <p className="text-center text-sm text-muted">{info}</p>
          ) : null}

          <button
            type="submit"
            className="btn btn-primary btn-lg w-full"
            disabled={busy}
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

        <div className="auth-oauth">
          <div className="auth-oauth-split" role="separator">
            <span>o continúa con</span>
          </div>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              className="btn btn-ghost btn-oauth w-full"
              onClick={() => handleOAuth("google")}
              disabled={busy}
            >
              <GoogleIcon />
              {oauthLoading === "google"
                ? "Conectando con Google…"
                : "Acceder con Google"}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-oauth w-full"
              onClick={() => handleOAuth("x")}
              disabled={busy}
            >
              <XIcon />
              {oauthLoading === "x" ? "Conectando con 𝕏…" : "Acceder con 𝕏"}
            </button>
          </div>
        </div>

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
