import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set a new password, Sensory Scout" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    // Supabase parses the recovery token from the URL hash automatically.
    const sub = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") setReady(true);
    });
    supabase.auth.getSession().then(({ data }) => { if (data.session) setReady(true); });
    return () => { sub.data.subscription.unsubscribe(); };
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) { setErr("Passwords don't match."); return; }
    setBusy(true); setErr(null);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { setErr(error.message); return; }
    navigate({ to: "/admin", replace: true });
  }

  return (
    <div className="min-h-dvh monk-paper">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-10">
        <h1 className="font-display text-3xl text-monk-ink">Set a new password</h1>
        {!ready ? (
          <p className="mt-4 text-sm text-monk-ink/75">
            Verifying your reset link, one moment.
          </p>
        ) : (
          <form onSubmit={onSubmit} className="mt-8 space-y-4">
            <label className="block">
              <span className="text-sm font-semibold text-monk-ink">New password</span>
              <input
                type="password" required minLength={10} autoComplete="new-password"
                value={password} onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-monk-ink/20 bg-white px-3 py-3 text-base"
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-monk-ink">Confirm</span>
              <input
                type="password" required minLength={10} autoComplete="new-password"
                value={confirm} onChange={(e) => setConfirm(e.target.value)}
                className="mt-1 block w-full rounded-lg border border-monk-ink/20 bg-white px-3 py-3 text-base"
              />
            </label>
            {err && <p className="text-sm text-red-700">{err}</p>}
            <button
              type="submit" disabled={busy}
              className="min-h-[52px] w-full rounded-xl bg-primary px-6 py-3 font-display text-lg font-bold text-primary-foreground disabled:opacity-60"
            >
              {busy ? "Saving." : "Save password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}