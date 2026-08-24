import { getSession } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/api";

/**
 * Tras supabase.auth.signInWithPassword en el cliente, sincroniza el perfil Prisma.
 */
export async function POST() {
  try {
    const session = await getSession();
    if (!session) {
      return jsonError("Credenciales de acceso denegadas", 401);
    }
    return jsonOk({ user: session });
  } catch (error) {
    console.error("login error", error);
    return jsonError("Fallo en la autenticación de operador", 500);
  }
}
