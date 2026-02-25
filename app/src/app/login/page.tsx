"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3, Loader2 } from "lucide-react";
import { ActionButton } from "@/components/ui/ActionButton";
import { ToneText } from "@/components/ui/ToneText";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(signInError.message || "Email atau password salah");
        setLoading(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal login");
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_0%,oklch(0.92_0.03_230/.7),transparent_40%),radial-gradient(circle_at_100%_100%,oklch(0.9_0.025_180/.65),transparent_45%)]" />

      <div className="relative z-10 w-full max-w-md">
        <div className="mb-8 flex flex-col items-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--brand)] text-white shadow-[var(--shadow-elev-2)]">
            <BarChart3 className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-strong)]">Owner Dashboard</h1>
          <ToneText as="p" tone="muted" className="mt-1 text-sm">
            Monitor bisnis Anda secara real-time
          </ToneText>
        </div>

        <Card className="surface-1 border-[var(--border)]">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-xl text-[var(--text-strong)]">Masuk</CardTitle>
            <CardDescription className="text-[var(--text-muted)]">
              Gunakan akun owner Anda untuk melanjutkan
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="owner@bisnis.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-[var(--bg-elev-2)]"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="........"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-[var(--bg-elev-2)]"
                  required
                />
              </div>

              {error ? (
                <div className="rounded-lg border border-[color:oklch(from_var(--tone-negative)_l_c_h_/0.35)] bg-[color:oklch(from_var(--tone-negative)_l_c_h_/0.1)] px-3 py-2 text-sm text-[var(--tone-negative)]">
                  {error}
                </div>
              ) : null}

              <ActionButton type="submit" disabled={loading} className="w-full">
                {loading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Memuat...
                  </span>
                ) : (
                  "Masuk"
                )}
              </ActionButton>
              <Link href="/auth/forgot-password" className="block text-center text-sm text-[var(--brand)] hover:underline">
                Lupa password?
              </Link>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

