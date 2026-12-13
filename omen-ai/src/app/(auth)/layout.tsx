import Link from "next/link";
import { redirect } from "next/navigation";
import { OmenLogo } from "@/components/Logo";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/app");
  return (
    <div className="omen-backdrop relative flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="omen-grid pointer-events-none absolute inset-0" />
      <Link href="/" className="relative mb-8">
        <OmenLogo size={44} />
      </Link>
      <div className="glass relative w-full max-w-md rounded-3xl p-7 sm:p-8 animate-fade-up">{children}</div>
      <p className="relative mt-6 text-xs text-faint">Your Intelligence. Your Games. Your World.</p>
    </div>
  );
}
