import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getPrefs } from "@/lib/prefs";
import { AppProvider } from "@/components/app/AppContext";
import { AppShell } from "@/components/app/AppShell";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return (
    <AppProvider initialUser={user} initialPrefs={getPrefs(user.id)}>
      <AppShell>{children}</AppShell>
    </AppProvider>
  );
}
