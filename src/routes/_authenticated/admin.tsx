import { createFileRoute, Outlet, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { checkIsAdmin } from "@/lib/admin.functions";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin, Sensory Scout" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fetcher = useServerFn(checkIsAdmin);
  const q = useQuery({
    queryKey: ["is-admin"],
    queryFn: () => fetcher(),
    retry: 1,
  });
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    toast.success("Signed out");
    navigate({ to: "/auth", replace: true });
  }

  if (q.isLoading) {
    return <div className="min-h-dvh monk-paper p-6 text-monk-ink/75">Checking access.</div>;
  }
  if (q.isError || !q.data?.isAdmin) {
    return (
      <div className="min-h-dvh monk-paper p-6">
        <h1 className="font-display text-2xl text-monk-ink">No admin access</h1>
        <p className="mt-2 text-sm text-monk-ink/75">
          This account isn't an admin. Ask an existing admin to invite you.
        </p>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={() => q.refetch()}
            disabled={q.isFetching}
            className="rounded-xl border border-monk-ink px-4 py-2 text-monk-ink disabled:opacity-60"
          >
            {q.isFetching ? "Checking." : "Try again"}
          </button>
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            className="rounded-xl bg-monk-ink px-4 py-2 text-monk-paper disabled:opacity-60"
          >
            {signingOut ? "Signing out." : "Sign out"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh monk-paper">
      <header className="border-b border-monk-ink/10 bg-monk-paper/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link to="/admin" className="font-display text-xl text-monk-ink">
            Sensory Scout, admin
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link to="/admin" activeOptions={{ exact: true }} activeProps={{ className: "font-bold" }} className="text-monk-ink/80">Overview</Link>
            <Link to="/admin/moderation" activeProps={{ className: "font-bold" }} className="text-monk-ink/80">Moderation</Link>
            <Link to="/admin/team" activeProps={{ className: "font-bold" }} className="text-monk-ink/80">Team</Link>
            <Link to="/admin/feedback" activeProps={{ className: "font-bold" }} className="text-monk-ink/80">Feedback</Link>
            <Link to="/admin/log" activeProps={{ className: "font-bold" }} className="text-monk-ink/80">Deletion log</Link>
            <button onClick={signOut} disabled={signingOut} className="text-monk-ink/75 underline">
              Sign out
            </button>
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-6 py-8">
        <Outlet />
      </div>
    </div>
  );
}