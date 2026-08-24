import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function safeNextPath(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//")
    ? value
    : "/timers";
}

/** En Vercel request.url puede no ser el dominio público. */
function getOrigin(request: Request) {
  const url = new URL(request.url);
  if (process.env.NODE_ENV === "development") {
    return url.origin;
  }

  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedProto =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";

  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }

  return url.origin;
}

/**
 * PKCE callback de Supabase Auth (OAuth Google/X y confirmación de correo).
 * Intercambia el `code` por sesión en cookies y redirige a /timers.
 */
export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const origin = getOrigin(request);
  const code = requestUrl.searchParams.get("code");
  const oauthError = requestUrl.searchParams.get("error");
  const next = safeNextPath(requestUrl.searchParams.get("next"));

  const redirectTo = (path: string) => NextResponse.redirect(new URL(path, origin));

  if (oauthError) {
    return redirectTo("/login?error=oauth");
  }

  if (!code) {
    return redirectTo("/login?error=auth");
  }

  try {
    const cookieStore = await cookies();
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || !anonKey) {
      console.error("OAuth callback: faltan variables de Supabase");
      return redirectTo("/login?error=auth");
    }

    const successRedirect = redirectTo(next);

    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
            successRedirect.cookies.set(name, value, options);
          });
        },
      },
    });

    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      console.error("OAuth callback: exchange failed", error.message);
      return redirectTo("/login?error=auth");
    }

    return successRedirect;
  } catch (error) {
    console.error("OAuth callback failed", error);
    return redirectTo("/login?error=auth");
  }
}
