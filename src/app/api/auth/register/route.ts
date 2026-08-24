import { ensureAppUser } from "@/lib/auth";
import { jsonError, jsonOk } from "@/lib/api";
import { createClient } from "@/lib/supabase/server";
import { registerSchema } from "@/lib/validations";

/**
 * Tras supabase.auth.signUp en el cliente, crea el User de Prisma
 * con el mismo id que Auth.
 */
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return jsonError(
        "Revisa tu correo para confirmar la cuenta y completar el enrolamiento",
        401
      );
    }

    const body = await request.json().catch(() => ({}));
    const parsed = registerSchema
      .pick({ name: true })
      .safeParse({
        name:
          typeof body === "object" && body && "name" in body
            ? body.name
            : user.user_metadata?.name,
      });

    const name = parsed.success
      ? parsed.data.name
      : typeof user.user_metadata?.name === "string"
        ? user.user_metadata.name
        : undefined;

    const profile = await ensureAppUser(user, name);
    return jsonOk({ user: profile }, 201);
  } catch (error) {
    console.error("register error", error);
    return jsonError("Fallo en el reclutamiento", 500);
  }
}
