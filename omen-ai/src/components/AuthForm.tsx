"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CheckCircle2, Eye, EyeOff } from "lucide-react";
import { api } from "@/lib/client/api";
import { Button, ErrorState, Input } from "@/components/ui";

function PasswordInput({ label, value, onChange, autoComplete }: { label: string; value: string; onChange: (v: string) => void; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input label={label} type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} required />
      <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-[34px] text-faint hover:text-fg" aria-label={show ? "Hide password" : "Show password"}>
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

function strength(p: string) {
  let s = 0;
  if (p.length >= 8) s++;
  if (p.length >= 12) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return s;
}

export function LoginForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api("/api/auth/login", { body: { identifier, password } });
      const next = sp.get("next");
      router.push(next && next.startsWith("/app") ? next : "/app");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold tracking-wider">Welcome back</h1>
        <p className="text-sm text-muted">Sign in to continue to OMEN AI.</p>
      </div>
      {error && <ErrorState message={error} />}
      <Input label="Email or username" value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" required autoFocus />
      <PasswordInput label="Password" value={password} onChange={setPassword} autoComplete="current-password" />
      <div className="flex justify-end">
        <Link href="/forgot-password" className="text-xs text-accent hover:underline">
          Forgot password?
        </Link>
      </div>
      <Button type="submit" className="w-full" size="lg" loading={loading}>
        Sign in
      </Button>
      <p className="text-center text-sm text-muted">
        New to OMEN?{" "}
        <Link href="/signup" className="font-semibold text-accent hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function SignupForm() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const s = strength(form.password);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api("/api/auth/signup", { body: form });
      router.push("/app");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold tracking-wider">Join OMEN</h1>
        <p className="text-sm text-muted">One account for your AI, games, servers and friends.</p>
      </div>
      {error && <ErrorState message={error} />}
      <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" required autoFocus />
      <Input
        label="Username"
        value={form.username}
        onChange={(e) => setForm({ ...form, username: e.target.value })}
        autoComplete="username"
        required
        minLength={3}
        maxLength={20}
        pattern="[A-Za-z0-9_]+"
        hint="3–20 characters: letters, numbers, underscores"
      />
      <div>
        <PasswordInput label="Password" value={form.password} onChange={(v) => setForm({ ...form, password: v })} autoComplete="new-password" />
        <div className="mt-2 flex gap-1" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className={`h-1 flex-1 rounded-full ${i < s ? (s < 3 ? "bg-danger" : s < 4 ? "bg-warning" : "bg-success") : "bg-surface-hover"}`} />
          ))}
        </div>
        <p className="mt-1 text-xs text-faint">At least 8 characters with a letter and a number.</p>
      </div>
      <Button type="submit" className="w-full" size="lg" loading={loading}>
        Create account
      </Button>
      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-accent hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState<null | string>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const r = await api<{ delivery: string }>("/api/auth/forgot", { body: { email } });
      setSent(r.delivery);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }
  if (sent)
    return (
      <div className="space-y-4 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
        <h1 className="font-display text-lg font-bold tracking-wider">Check your inbox</h1>
        <p className="text-sm text-muted">If an account exists for {email}, a reset link is on its way. It expires in 1 hour.</p>
        {sent === "console" && (
          <p className="rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs text-warning">
            Email (SMTP) isn&apos;t configured on this server, so the link was printed to the server console. Configure SMTP_* settings for real delivery.
          </p>
        )}
        <Link href="/login" className="text-sm text-accent hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold tracking-wider">Reset password</h1>
        <p className="text-sm text-muted">We&apos;ll email you a secure link to choose a new password.</p>
      </div>
      {error && <ErrorState message={error} />}
      <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
      <Button type="submit" className="w-full" size="lg" loading={loading}>
        Send reset link
      </Button>
      <p className="text-center text-sm">
        <Link href="/login" className="text-accent hover:underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}

export function ResetForm() {
  const sp = useSearchParams();
  const router = useRouter();
  const token = sp.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password !== confirm) return setError("Passwords don't match.");
    setLoading(true);
    setError("");
    try {
      await api("/api/auth/reset", { body: { token, password } });
      setDone(true);
      setTimeout(() => router.push("/login"), 1800);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }
  if (!token) return <ErrorState message="This reset link is missing its token. Request a new one." />;
  if (done)
    return (
      <div className="space-y-3 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
        <p className="text-sm text-muted">Password updated. Redirecting to sign in…</p>
      </div>
    );
  return (
    <form onSubmit={submit} className="space-y-4">
      <h1 className="font-display text-xl font-bold tracking-wider">Choose a new password</h1>
      {error && <ErrorState message={error} />}
      <PasswordInput label="New password" value={password} onChange={setPassword} autoComplete="new-password" />
      <PasswordInput label="Confirm password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
      <Button type="submit" className="w-full" size="lg" loading={loading}>
        Update password
      </Button>
    </form>
  );
}
