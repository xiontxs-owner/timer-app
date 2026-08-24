import { notFound, redirect } from "next/navigation";
import { ProtocolTheme } from "@/components/ProtocolTheme";
import { TimerRunner } from "@/components/TimerRunner";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEFAULT_SOUND_STYLE, normalizeSoundId } from "@/lib/sounds";

type RunTimerPageProps = {
  params: Promise<{ id: string }>;
};

export default async function RunTimerPage({ params }: RunTimerPageProps) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { id } = await params;
  const [timer, user] = await Promise.all([
    prisma.timer.findFirst({
      where: { id, userId: session.id },
      include: {
        steps: { orderBy: { position: "asc" } },
      },
    }),
    prisma.user.findUnique({
      where: { id: session.id },
      select: {
        shortBeepSound: true,
        longBeepSound: true,
      },
    }),
  ]);

  if (!timer) notFound();

  const soundStyle = normalizeSoundId(
    user?.shortBeepSound || user?.longBeepSound,
    DEFAULT_SOUND_STYLE
  );

  return (
    <main className="min-h-screen">
      <ProtocolTheme theme={timer.theme} />
      <TimerRunner timer={timer} soundPrefs={{ soundStyle }} />
    </main>
  );
}
