import { z } from "zod";
import { getSession } from "@/lib/auth";
import { jsonError, jsonOk, unauthorized } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const reorderSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1).max(500),
});

/**
 * Persist arsenal order. Body: { orderedIds: string[] } in display order.
 * Only timers owned by the current user are updated.
 */
export async function PUT(request: Request) {
  const session = await getSession();
  if (!session) return unauthorized();

  try {
    const body = await request.json();
    const parsed = reorderSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Orden de protocolos no válido");
    }

    const { orderedIds } = parsed.data;
    const uniqueIds = [...new Set(orderedIds)];
    if (uniqueIds.length !== orderedIds.length) {
      return jsonError("Orden de protocolos no válido");
    }

    const owned = await prisma.timer.findMany({
      where: { userId: session.id, id: { in: uniqueIds } },
      select: { id: true },
    });

    if (owned.length !== uniqueIds.length) {
      return jsonError("Algunos protocolos no pertenecen a tu unidad", 403);
    }

    await prisma.$transaction(
      uniqueIds.map((id, index) =>
        prisma.timer.update({
          where: { id },
          data: { sortOrder: index },
        })
      )
    );

    return jsonOk({ ok: true, orderedIds: uniqueIds });
  } catch (error) {
    console.error("reorder timers error", error);
    return jsonError("No se pudo guardar el orden del arsenal", 500);
  }
}
