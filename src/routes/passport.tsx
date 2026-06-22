import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/scout/AppShell";
import { PassportBook } from "@/components/scout/PassportBook";
import { getStampProgress } from "@/lib/ratings.functions";
import { getDeviceId } from "@/lib/device-id";
import type { PhilatelistTier, MasterSetKey } from "@/lib/stickers";

type Stamp = {
  slug: string;
  name: string;
  zone: string;
  accentHue: number;
  progress: number;
  unlocked: boolean;
  count?: number;
  lastStampedAt?: string | null;
  landmark?: boolean;
  explorer?: boolean;
  firstRater?: boolean;
  secretFind?: boolean;
  philatelist?: PhilatelistTier | null;
  master?: { setName: string } | null;
};

type Progress = {
  ratingsPerStamp: number;
  totalRatings: number;
  stamps: Stamp[];
  philatelistTier: PhilatelistTier | null;
  masterSets: { key: MasterSetKey; name: string }[];
};

export const Route = createFileRoute("/passport")({
  head: () => ({
    meta: [
      { title: "Passport — Sensory Scout" },
      { name: "description", content: "Your stamp collection across the IOE Library." },
    ],
  }),
  component: PassportPage,
});

function PassportPage() {
  const [data, setData] = useState<Progress | null>(null);

  useEffect(() => {
    getStampProgress({ data: { deviceId: getDeviceId() } })
      .then((d) => setData(d as Progress))
      .catch(() => { /* noop */ });
  }, []);

  return (
    <AppShell centered>
      <div className="flex w-full flex-col">
        <PassportBook
          stamps={data?.stamps ?? []}
        />
      </div>
    </AppShell>
  );
}
