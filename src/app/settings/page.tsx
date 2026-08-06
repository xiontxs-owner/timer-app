import { redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { SettingsForm } from "@/components/SettingsForm";
import { getSession } from "@/lib/auth";

export default async function SettingsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <div className="min-h-screen">
      <Navbar userName={session.name} />
      <main className="px-4 py-8 sm:px-6">
        <SettingsForm />
      </main>
    </div>
  );
}
