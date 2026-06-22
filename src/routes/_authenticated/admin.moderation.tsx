import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { listFlaggedRatings, moderateRating } from "@/lib/admin.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/moderation")({
  component: ModerationQueue,
});

function ModerationQueue() {
  const queryClient = useQueryClient();
  const fetchRatings = useServerFn(listFlaggedRatings);
  const moderate = useServerFn(moderateRating);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const ratingsQuery = useQuery({
    queryKey: ["admin-moderation"],
    queryFn: () => fetchRatings(),
  });
  const mutation = useMutation({
    mutationFn: (input: {
      ratingId: string;
      includedInPublic: boolean;
      noteVisible: boolean;
      reason: string;
    }) => moderate({ data: input }),
    onSuccess: () => {
      toast.success("Moderation decision saved");
      queryClient.invalidateQueries({ queryKey: ["admin-moderation"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    },
    onError: (error: Error) => toast.error("Could not save decision", { description: error.message }),
  });

  if (ratingsQuery.isLoading) return <p className="text-monk-ink/75">Loading.</p>;
  if (ratingsQuery.isError) return <p role="alert" className="text-destructive">Could not load moderation queue.</p>;

  const ratings = ratingsQuery.data?.ratings ?? [];
  return (
    <div>
      <h1 className="font-display text-3xl text-monk-ink">Rating moderation</h1>
      <p className="mt-1 text-sm text-monk-ink/75">
        Review repeat, burst, and duplicate-note submissions before raw data is deleted.
      </p>

      <ul className="mt-6 space-y-3">
        {ratings.length === 0 && (
          <li className="rounded-xl border border-monk-ink/10 bg-card p-4 text-sm text-monk-ink/75">
            Nothing needs review.
          </li>
        )}
        {ratings.map((rating) => {
          const space = Array.isArray(rating.spaces) ? rating.spaces[0] : rating.spaces;
          const reason = reasons[rating.id] ?? rating.review_reason ?? "Admin review";
          return (
            <li key={rating.id} className="rounded-xl border border-monk-ink/10 bg-card p-4 text-sm text-monk-ink">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold">{space?.name ?? "Unknown space"}</h2>
                  <p className="text-xs text-monk-ink/75">
                    {new Date(rating.created_at).toLocaleString()} · device {rating.device_id}
                  </p>
                </div>
                <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                  {rating.review_reason ?? "Manual review"}
                </span>
              </div>

              <p className="mt-3 text-xs text-monk-ink/75">
                Noise {rating.noise ?? "–"}, light {rating.light ?? "–"}, crowd {rating.crowd ?? "–"}, temperature {rating.temp ?? "–"}
              </p>
              {rating.note && (
                <blockquote className="mt-2 border-l-2 border-monk-ink/20 pl-3 text-sm">
                  {rating.note}
                </blockquote>
              )}

              <label className="mt-3 block text-xs font-semibold">
                Decision reason
                <input
                  value={reason}
                  maxLength={280}
                  onChange={(event) => setReasons((current) => ({ ...current, [rating.id]: event.target.value }))}
                  className="mt-1 min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                />
              </label>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={mutation.isPending || reason.trim().length === 0}
                  onClick={() => mutation.mutate({
                    ratingId: rating.id,
                    includedInPublic: true,
                    noteVisible: Boolean(rating.note),
                    reason: reason.trim(),
                  })}
                  className="min-h-11 rounded-full bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-50"
                >
                  Include rating
                </button>
                <button
                  type="button"
                  disabled={mutation.isPending || reason.trim().length === 0}
                  onClick={() => mutation.mutate({
                    ratingId: rating.id,
                    includedInPublic: false,
                    noteVisible: false,
                    reason: reason.trim(),
                  })}
                  className="min-h-11 rounded-full border border-input bg-background px-4 font-semibold disabled:opacity-50"
                >
                  Keep excluded
                </button>
                {rating.included_in_public && rating.note && !rating.note_visible && (
                  <button
                    type="button"
                    disabled={mutation.isPending || reason.trim().length === 0}
                    onClick={() => mutation.mutate({
                      ratingId: rating.id,
                      includedInPublic: true,
                      noteVisible: true,
                      reason: reason.trim(),
                    })}
                    className="min-h-11 rounded-full border border-input bg-background px-4 font-semibold disabled:opacity-50"
                  >
                    Show note too
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}