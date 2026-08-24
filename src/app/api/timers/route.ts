import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { jsonError, jsonOk, unauthorized } from "@/lib/api";
import { stepsToDurations, timerSchema } from "@/lib/validations";

export async function GET() {
  const session = await getSession();
  if (!session) return unauthorized();

  const timers = await prisma.timer.findMany({
    where: { userId: session.id },
    include: {
      steps: { orderBy: { position: "asc" } },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  return jsonOk({ timers });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return unauthorized();

  try {
    const body = await request.json();
    const parsed = timerSchema.safeParse(body);

    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "Datos no válidos";
      return jsonError(message);
    }

    const steps = stepsToDurations(parsed.data.steps);

    const last = await prisma.timer.findFirst({
      where: { userId: session.id },
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true },
    });
    const nextOrder = (last?.sortOrder ?? -1) + 1;

    const timer = await prisma.timer.create({
      data: {
        name: parsed.data.name,
        repetitions: parsed.data.repetitions,
        theme: parsed.data.theme,
        sortOrder: nextOrder,
        userId: session.id,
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

    return jsonOk({ timer }, 201);
  } catch (error) {
    console.error("create timer error", error);
    const detail =
      error instanceof Error ? error.message : "Error desconocido";
    // Surface actionable DB/schema issues (e.g. missing columns)
    if (
      /Unknown arg|does not exist|no such column|startBeep|theme/i.test(detail)
    ) {
      return jsonError(
        "Error de base de datos al forjar el protocolo. Reinicia el servidor o ejecuta: npx prisma db push",
        500
      );
    }
    return jsonError("No se pudo forjar el protocolo", 500);
  }
}
