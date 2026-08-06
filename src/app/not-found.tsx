import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="card max-w-md p-8 text-center">
        <p className="eyebrow mb-2 justify-center">Señal perdida · 404</p>
        <h1 className="heading-mecha text-3xl">Objetivo no localizado</h1>
        <p className="mt-3 text-muted">
          El protocolo o la ruta solicitada no existe, o tu unidad no tiene
          autorización para acceder.
        </p>
        <Link href="/timers" className="btn btn-primary mt-6">
          Volver al arsenal
        </Link>
      </div>
    </main>
  );
}
