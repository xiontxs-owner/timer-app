import { AuthForm } from "@/components/AuthForm";

type LoginPageProps = {
  searchParams: Promise<{ next?: string }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath =
    params.next && params.next.startsWith("/") ? params.next : "/timers";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <AuthForm mode="login" nextPath={nextPath} />
    </main>
  );
}
