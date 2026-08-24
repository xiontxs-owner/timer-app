import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { jsonError, jsonOk, notFound, unauthorized } from "@/lib/api";
import { stepsToDurations, timerSchema } from "@/lib/validations";

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function getOwnedTimer(id: string, userId: string) {
  return prisma.timer.findFirst({
    where: { id, userId },
    include: {
      steps: { orderBy: { position: "asc" } },
    },
  });
}

export async function GET(_request: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { id } = await context.params;
  const timer = await getOwnedTimer(id, session.id);
  if (!timer) return notFound("Protocolo no localizado");

  return jsonOk({ timer });
}

export async function PUT(request: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { id } = await context.params;
  const existing = await getOwnedTimer(id, session.id);
  if (!existing) return notFound("Protocolo no localizado");

  try {
    const body = await request.json();
    const parsed = timerSchema.safeParse(body);

    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "Datos no válidos";
      return jsonError(message);
    }

    const steps = stepsToDurations(parsed.data.steps);

    const timer = await prisma.$transaction(async (tx) => {
      await tx.timerStep.deleteMany({ where: { timerId: id } });

      return tx.timer.update({
        where: { id },
        data: {
          name: parsed.data.name,
          repetitions: parsed.data.repetitions,
          theme: parsed.data.theme,
          steps: {
            create: steps.map((step) => ({
              name: step.name,
              duration: step.duration,
              position: step.position,
              startBeep: step.startBeep,
            })),
          },
        },
        include: {
          steps: { orderBy: { position: "asc" } },
        },
      });
    });

    return jsonOk({ timer });
  } catch (error) {
    console.error("update timer error", error);
    const detail =
      error instanceof Error ? error.message : "Error desconocido";
    if (
      /Unknown arg|does not exist|no such column|startBeep|theme/i.test(detail)
    ) {
      return jsonError(
        "Error de base de datos al reconfigurar. Reinicia el servidor o ejecuta: npx prisma db push",
        500
      );
    }
    return jsonError("No se pudo reconfigurar el protocolo", 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) return unauthorized();

  const { id } = await context.params;
  const existing = await getOwnedTimer(id, session.id);
  if (!existing) return notFound("Protocolo no localizado");

  await prisma.timer.delete({ where: { id } });
  return jsonOk({ ok: true });
}
