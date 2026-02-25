"use client";

import Link from "next/link";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { ActionButton } from "@/components/ui/ActionButton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setMessage(null);
    setError(null);

    const supabase = createSupabaseBrowserClient();
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });

    if (resetError) setError(resetError.message);
    else setMessage("Link reset password telah dikirim jika email terdaftar.");

    setLoading(false);
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md items-center px-4">
      <div className="surface-1 w-full border border-[var(--border)] p-5">
        <h1 className="text-lg font-semibold text-[var(--text-strong)]">Reset Password</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">Masukkan email akun untuk menerima link reset.</p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@bisnis.com"
              required
            />
          </div>
          {message ? <p className="text-sm text-[var(--success)]">{message}</p> : null}
          {error ? <p className="text-sm text-[var(--danger)]">{error}</p> : null}
          <ActionButton type="submit" disabled={loading} className="w-full">
            {loading ? "Mengirim..." : "Kirim Link Reset"}
          </ActionButton>
        </form>

        <Link href="/login" className="mt-4 inline-block text-sm text-[var(--brand)] hover:underline">
          Kembali ke Login
        </Link>
      </div>
    </div>
  );
}

