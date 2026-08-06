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
      steps: { orderBy: { order: "asc" } },
    },
    orderBy: { updatedAt: "desc" },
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

    const timer = await prisma.timer.create({
      data: {
        name: parsed.data.name,
        repetitions: parsed.data.repetitions,
        userId: session.id,
        steps: {
          create: steps,
        },
      },
      include: {
        steps: { orderBy: { order: "asc" } },
      },
    });

    return jsonOk({ timer }, 201);
  } catch (error) {
    console.error("create timer error", error);
    return jsonError("No se pudo forjar el protocolo", 500);
  }
}
