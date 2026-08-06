import { notFound, redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { TimerForm } from "@/components/TimerForm";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type EditTimerPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditTimerPage({ params }: EditTimerPageProps) {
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
    <div className="min-h-screen">
      <Navbar userName={session.name} />
      <main className="px-4 py-8 sm:px-6">
        <TimerForm
          mode="edit"
          timerId={timer.id}
          initial={{
            name: timer.name,
            repetitions: timer.repetitions,
            steps: timer.steps.map((step) => ({
              name: step.name,
              duration: step.duration,
            })),
          }}
        />
      </main>
    </div>
  );
}
