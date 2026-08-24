import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Chakra_Petch, Orbitron } from "next/font/google";
import { AppHeader } from "@/components/AppHeader";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ThemeScript } from "@/components/ThemeScript";
import {
  DEFAULT_THEME,
  normalizeTheme,
  themeClassName,
  THEME_COOKIE_NAME,
  type Theme,
} from "@/lib/theme";
import "./globals.css";

const chakraPetch = Chakra_Petch({
  variable: "--font-chakra",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const orbitron = Orbitron({
  variable: "--font-orbitron",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: "Tactikl_Timers — Protocolos de combate cronometrados",
  description:
    "Forja, despliega y domina misiones con fases y ciclos de asalto.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const cookieTheme = cookieStore.get(THEME_COOKIE_NAME)?.value;
  const theme: Theme = normalizeTheme(cookieTheme ?? DEFAULT_THEME);

  return (
    <html
      lang="es"
      className={`${chakraPetch.variable} ${orbitron.variable} ${themeClassName(theme)} h-full antialiased`}
      data-theme={theme}
      style={{ colorScheme: "dark" }}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        {/* beforeInteractive theme bootstrap — must live in root layout */}
        <ThemeScript />
        <ThemeProvider initialTheme={theme}>
          <AppHeader />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
