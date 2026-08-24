import type { User as SupabaseUser } from "@supabase/supabase-js";
import { prisma } from "./prisma";
import { createClient } from "./supabase/server";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
};

function firstNonEmpty(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}

function displayNameFrom(
  user: Pick<SupabaseUser, "email" | "user_metadata">,
  nameOverride?: string
) {
  const override = nameOverride?.trim();
  if (override) return override;

  const meta = user.user_metadata ?? {};
  const metaName = firstNonEmpty(
    meta.name,
    meta.full_name,
    meta.user_name,
    meta.preferred_username,
    meta.given_name
  );
  if (metaName) return metaName;

  const emailName = user.email?.split("@")[0];
  return emailName?.trim() || "Operador";
}

/** Twitter/X a menudo no entrega email. Prisma exige uno único. */
function emailFrom(user: Pick<SupabaseUser, "id" | "email">) {
  const email = user.email?.trim().toLowerCase();
  if (email) return email;
  return `${user.id}@oauth.local`;
}

/**
 * Crea o actualiza la fila Prisma `User` con el mismo UUID que Supabase Auth.
 * Prisma solo guarda perfil + timers; la contraseña nunca sale de Supabase.
 */
export async function ensureAppUser(
  user: SupabaseUser,
  nameOverride?: string
): Promise<SessionUser> {
  const email = emailFrom(user);
  const name = displayNameFrom(user, nameOverride);

  const profile = await prisma.user.upsert({
    where: { id: user.id },
    create: {
      id: user.id,
      email,
      name,
    },
    update: {
      email,
      ...(nameOverride?.trim() ? { name: nameOverride.trim() } : {}),
    },
  });

  return {
    id: profile.id,
    email: profile.email,
    name: profile.name,
  };
}

/** Sesión actual de Supabase Auth, sincronizada con el perfil Prisma. */
export async function getSession(): Promise<SessionUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) return null;

  try {
    return await ensureAppUser(user);
  } catch (syncError) {
    console.error("No se pudo sincronizar el perfil Prisma", syncError);
    return {
      id: user.id,
      email: emailFrom(user),
      name: displayNameFrom(user),
    };
  }
}

export async function requireUser(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}
