import { Navbar } from "@/components/Navbar";
import { getSession } from "@/lib/auth";

/** Global header present on every screen. */
export async function AppHeader() {
  const session = await getSession();
  return <Navbar userName={session?.name} />;
}
