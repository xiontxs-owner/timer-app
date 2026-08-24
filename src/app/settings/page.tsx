import { redirect } from "next/navigation";
import { SettingsForm } from "@/components/SettingsForm";
import { ThemeSync } from "@/components/ThemeSync";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEFAULT_SOUND_STYLE, normalizeSoundId } from "@/lib/sounds";
import { DEFAULT_THEME, normalizeTheme } from "@/lib/theme";

export default async function SettingsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: {
      shortBeepSound: true,
      longBeepSound: true,
      uiTheme: true,
    },
  });

  const soundStyle = normalizeSoundId(
    user?.shortBeepSound || user?.longBeepSound,
    DEFAULT_SOUND_STYLE
  );

  return (
    <div className="min-h-screen">
      <ThemeSync />
      <main className="px-4 py-8 sm:px-6">
        <SettingsForm
          initialPrefs={{
            soundStyle,
            uiTheme: normalizeTheme(user?.uiTheme ?? DEFAULT_THEME),
          }}
        />
      </main>
    </div>
  );
}
