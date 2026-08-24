import { AuthForm } from "@/components/AuthForm";

type LoginPageProps = {
  searchParams: Promise<{ next?: string; error?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath =
    params.next && params.next.startsWith("/") ? params.next : "/timers";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      {params.error ? (
        <p className="mb-4 text-center text-sm text-muted">
          No se pudo confirmar la sesión. Intenta entrar de nuevo.
        </p>
      ) : null}
      <AuthForm mode="login" nextPath={nextPath} />
    </main>
  );
}
