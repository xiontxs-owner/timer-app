import { redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { TimerForm } from "@/components/TimerForm";
import { getSession } from "@/lib/auth";

export default async function NewTimerPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <div className="min-h-screen">
      <Navbar userName={session.name} />
      <main className="px-4 py-8 sm:px-6">
        <TimerForm mode="create" />
      </main>
    </div>
  );
}
