"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import type { PublicStats } from "@/server/stats";
import { useLiveStats } from "./store";

/** Re-renders the server charts of the page when a new donation arrives. Renders nothing. */
export default function LiveRefresher({ initial }: { initial: PublicStats }) {
  const router = useRouter();
  const { stats } = useLiveStats(initial);
  const last = useRef(initial.liveCount);
  useEffect(() => {
    if (stats.liveCount !== last.current) {
      last.current = stats.liveCount;
      router.refresh();
    }
  }, [stats.liveCount, router]);
  return null;
}
