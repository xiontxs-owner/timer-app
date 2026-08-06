import Link from "next/link";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { TimerCard } from "@/components/TimerCard";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function TimersPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const timers = await prisma.timer.findMany({
    where: { userId: session.id },
    include: {
      steps: { orderBy: { order: "asc" } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="min-h-screen">
      <Navbar userName={session.name} />

      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow">Centro de mando</p>
            <h1 className="heading-mecha mt-2 text-3xl sm:text-4xl">
              Arsenal de misiones
            </h1>
            <p className="mt-2 max-w-xl text-muted">
              Protocolos privados con fases y ciclos de asalto. Solo tu unidad
              puede ver, forjar y desplegar estas misiones.
            </p>
          </div>

          <Link href="/timers/new" className="btn btn-primary btn-lg">
            + Nuevo protocolo
          </Link>
        </div>

        {timers.length === 0 ? (
          <div className="card fade-in px-6 py-14 text-center">
            <div className="icon-plate mx-auto mb-4 h-16 w-16 text-3xl">⏱</div>
            <h2 className="heading-mecha text-2xl tracking-[0.08em]">
              Arsenal vacío
            </h2>
            <p className="mx-auto mt-2 max-w-md text-muted">
              Forja tu primer protocolo de combate: entrenamientos, briefings o
              cualquier operación con fases cronometradas.
            </p>
            <Link href="/timers/new" className="btn btn-primary btn-lg mt-6">
              Forjar primer protocolo
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {timers.map((timer) => (
              <TimerCard key={timer.id} timer={timer} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
