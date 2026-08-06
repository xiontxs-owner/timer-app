import { prisma } from "@/lib/prisma";
import {
  createSession,
  getUserByEmail,
  hashPassword,
} from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/api";
import { registerSchema } from "@/lib/validations";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "Datos no válidos";
      return jsonError(message);
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await getUserByEmail(email);
    if (existing) {
      return jsonError("Ese canal de correo ya está enrolado", 409);
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email,
        passwordHash,
      },
    });

    await createSession({
      id: user.id,
      email: user.email,
      name: user.name,
    });

    return jsonOk(
      {
        user: { id: user.id, email: user.email, name: user.name },
      },
      201
    );
  } catch (error) {
    console.error("register error", error);
    return jsonError("Fallo en el reclutamiento", 500);
  }
}
