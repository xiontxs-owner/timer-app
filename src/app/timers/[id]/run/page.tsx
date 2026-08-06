import { notFound, redirect } from "next/navigation";
import { TimerRunner } from "@/components/TimerRunner";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type RunTimerPageProps = {
  params: Promise<{ id: string }>;
};

export default async function RunTimerPage({ params }: RunTimerPageProps) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { id } = await params;
  const timer = await prisma.timer.findFirst({
    where: { id, userId: session.id },
    include: {
      steps: { orderBy: { order: "asc" } },
    },
  });

  if (!timer) notFound();

  return (
    <main className="min-h-screen">
      <TimerRunner timer={timer} />
    </main>
  );
}
