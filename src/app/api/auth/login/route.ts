import {
  createSession,
  getUserByEmail,
  verifyPassword,
} from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/api";
import { loginSchema } from "@/lib/validations";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "Datos no válidos";
      return jsonError(message);
    }

    const user = await getUserByEmail(parsed.data.email);
    if (!user) {
      return jsonError("Credenciales de acceso denegadas", 401);
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      return jsonError("Credenciales de acceso denegadas", 401);
    }

    await createSession({
      id: user.id,
      email: user.email,
      name: user.name,
    });

    return jsonOk({
      user: { id: user.id, email: user.email, name: user.name },
    });
  } catch (error) {
    console.error("login error", error);
    return jsonError("Fallo en la autenticación de operador", 500);
  }
}
