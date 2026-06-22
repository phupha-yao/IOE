import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Staff sign in, Sensory Scout" },
      { name: "description", content: "Sign in to the Sensory Scout admin dashboard." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) navigate({ to: "/admin", replace: true });
    });
  }, [navigate]);

  async function onGoogle() {
    setBusy(true); setErr(null);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin + "/admin",
      extraParams: { hd: "withcicely.com", prompt: "select_account" },
    });
    if (result.error) {
      setBusy(false);
      const msg = result.error.message ?? "Sign in failed.";
      setErr(msg);
      toast.error("Sign in failed", { description: msg });
      return;
    }
    if (result.redirected) return;
    toast.success("Signed in");
    navigate({ to: "/admin", replace: true });
  }

  return (
    <div className="min-h-dvh monk-paper">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-10">
        <h1 className="font-display text-3xl text-monk-ink">Staff sign in</h1>
        <p className="mt-2 text-sm text-monk-ink/75">
          Admin dashboard for Sensory Scout. Sign in with your withcicely.com Google account.
        </p>
        <div className="mt-8 space-y-4">
          <button
            type="button"
            onClick={onGoogle}
            disabled={busy}
            className="min-h-[52px] w-full rounded-xl bg-primary px-6 py-3 font-display text-lg font-bold text-primary-foreground disabled:opacity-60"
          >
            {busy ? "Opening Google." : "Continue with Google"}
          </button>
          {err && <p className="text-sm text-red-700">{err}</p>}
          <p className="text-xs text-monk-ink/75">
            Access is restricted to the Cicely admin team. If you sign in with a different account, you won't see the dashboard.
          </p>
        </div>
        <Link to="/" className="mt-10 text-center text-sm text-monk-ink/75 underline">
          Back to the app
        </Link>
      </div>
    </div>
  );
}