import { z } from "zod";
import { getSession } from "@/lib/auth";
import { jsonError, jsonOk, unauthorized } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import {
  DEFAULT_SOUND_STYLE,
  SOUND_IDS,
  normalizeSoundId,
} from "@/lib/sounds";
import {
  DEFAULT_THEME,
  THEME_IDS,
  normalizeTheme,
} from "@/lib/theme";

const preferencesSchema = z.object({
  /** Single global sound style for short + long beeps */
  soundStyle: z.enum(SOUND_IDS).optional(),
  /** Legacy aliases — still accepted; both map to the same style */
  shortBeepSound: z.enum(SOUND_IDS).optional(),
  longBeepSound: z.enum(SOUND_IDS).optional(),
  uiTheme: z.enum(THEME_IDS).optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session) return unauthorized();

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: {
      shortBeepSound: true,
      longBeepSound: true,
      uiTheme: true,
    },
  });

  if (!user) return unauthorized();

  const soundStyle = normalizeSoundId(
    user.shortBeepSound || user.longBeepSound,
    DEFAULT_SOUND_STYLE
  );

  return jsonOk({
    soundStyle,
    shortBeepSound: soundStyle,
    longBeepSound: soundStyle,
    uiTheme: normalizeTheme(user.uiTheme ?? DEFAULT_THEME),
  });
}

export async function PUT(request: Request) {
  const session = await getSession();
  if (!session) return unauthorized();

  try {
    const body = await request.json();
    const parsed = preferencesSchema.safeParse(body);

    if (!parsed.success || Object.keys(parsed.data).length === 0) {
      return jsonError("Preferencias no válidas");
    }

    const style =
      parsed.data.soundStyle ??
      parsed.data.shortBeepSound ??
      parsed.data.longBeepSound;

    const user = await prisma.user.update({
      where: { id: session.id },
      data: {
        ...(style
          ? { shortBeepSound: style, longBeepSound: style }
          : {}),
        ...(parsed.data.uiTheme ? { uiTheme: parsed.data.uiTheme } : {}),
      },
      select: {
        shortBeepSound: true,
        longBeepSound: true,
        uiTheme: true,
      },
    });

    const soundStyle = normalizeSoundId(
      user.shortBeepSound || user.longBeepSound,
      DEFAULT_SOUND_STYLE
    );

    return jsonOk({
      soundStyle,
      shortBeepSound: soundStyle,
      longBeepSound: soundStyle,
      uiTheme: normalizeTheme(user.uiTheme),
    });
  } catch (error) {
    console.error("preferences update error", error);
    return jsonError("No se pudieron guardar las preferencias", 500);
  }
}
