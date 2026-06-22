import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { listAdmins, inviteAdmin, revokeAdmin } from "@/lib/admin.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/team")({
  component: TeamPage,
});

function TeamPage() {
  const listFn = useServerFn(listAdmins);
  const inviteFn = useServerFn(inviteAdmin);
  const revokeFn = useServerFn(revokeAdmin);
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin-team"], queryFn: () => listFn() });
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function invite(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(null); setMsg(null);
    try {
      await inviteFn({ data: { email } });
      const sent = email;
      setMsg(`Invite sent to ${sent}.`);
      setEmail("");
      qc.invalidateQueries({ queryKey: ["admin-team"] });
      toast.success(`Invite sent to ${sent}`);
    } catch (e: any) {
      const msg = e.message ?? "Could not invite";
      setErr(msg);
      toast.error("Couldn't send invite", { description: msg });
    }
    finally { setBusy(false); }
  }

  async function revoke(userId: string) {
    if (!confirm("Remove this admin?")) return;
    try {
      await revokeFn({ data: { userId } });
      qc.invalidateQueries({ queryKey: ["admin-team"] });
      toast.success("Admin removed");
    } catch (e: any) {
      const msg = e.message ?? "Could not revoke";
      setErr(msg);
      toast.error("Couldn't remove admin", { description: msg });
    }
  }

  return (
    <div>
      <h1 className="font-display text-3xl text-monk-ink">Team</h1>
      <p className="mt-1 text-sm text-monk-ink/75">Invite admins by email. They'll get a link to set a password.</p>

      <form onSubmit={invite} className="mt-6 flex gap-2">
        <input
          type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
          placeholder="name@example.com"
          className="flex-1 rounded-lg border border-monk-ink/20 bg-white px-3 py-2 text-sm"
        />
        <button disabled={busy} className="rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-60">
          {busy ? "Inviting." : "Invite"}
        </button>
      </form>
      {msg && <p className="mt-2 text-sm text-monk-ink/80">{msg}</p>}
      {err && <p className="mt-2 text-sm text-red-700">{err}</p>}

      <ul className="mt-8 divide-y divide-monk-ink/10 rounded-xl border border-monk-ink/10 bg-white">
        {(q.data?.admins ?? []).map((a) => (
          <li key={a.userId} className="flex items-center justify-between px-4 py-3 text-sm">
            <span className="text-monk-ink">{a.email ?? a.userId}</span>
            {a.userId === q.data?.selfUserId ? (
              <span className="text-xs text-monk-ink/75">you</span>
            ) : (
              <button onClick={() => revoke(a.userId)} className="text-xs text-red-700 underline">
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}