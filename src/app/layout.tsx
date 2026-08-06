import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Chakra_Petch, Orbitron } from "next/font/google";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ThemeScript } from "@/components/ThemeScript";
import {
  DEFAULT_THEME,
  isTheme,
  THEME_COOKIE_NAME,
  type Theme,
} from "@/lib/theme";
import "./globals.css";

/** Square, technical UI font — SpaceX HUD / industrial readout feel */
const chakraPetch = Chakra_Petch({
  variable: "--font-chakra",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

/** Geometric display for titles and large telemetry */
const orbitron = Orbitron({
  variable: "--font-orbitron",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: "PulseTimers — Protocolos de combate cronometrados",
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
  const theme: Theme = isTheme(cookieTheme) ? cookieTheme : DEFAULT_THEME;

  return (
    <html
      lang="es"
      className={`${chakraPetch.variable} ${orbitron.variable} ${theme} h-full antialiased`}
      data-theme={theme}
      style={{ colorScheme: theme }}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        <ThemeScript />
        <ThemeProvider initialTheme={theme}>{children}</ThemeProvider>
      </body>
    </html>
  );
}
