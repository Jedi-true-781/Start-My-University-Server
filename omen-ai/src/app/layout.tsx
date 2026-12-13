import type { Metadata, Viewport } from "next";
import "@fontsource/orbitron/latin-500.css";
import "@fontsource/orbitron/latin-700.css";
import "@fontsource/orbitron/latin-900.css";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";
import { getPrefs } from "@/lib/prefs";
import { UIProvider } from "@/components/ui";

export const metadata: Metadata = {
  title: { default: "OMEN AI — Your Intelligence. Your Games. Your World.", template: "%s · OMEN AI" },
  description: "OMEN AI combines an advanced AI assistant, game launcher, multiplayer server browser and gaming community in one platform.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#07070b", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Apply saved appearance on the server to avoid a flash of the wrong theme.
  const user = await getCurrentUser();
  const p = user ? getPrefs(user.id) : null;
  return (
    <html
      lang={p?.language || "en"}
      data-theme={p?.theme || "dark"}
      data-accent={p?.accent || "purple"}
      data-motion={p?.reduceMotion ? "reduce" : "full"}
      data-contrast={p?.highContrast ? "high" : "normal"}
      style={{ ["--font-scale" as string]: String(p?.fontScale || 1) }}
      suppressHydrationWarning
    >
      <body>
        <UIProvider>{children}</UIProvider>
      </body>
    </html>
  );
}
