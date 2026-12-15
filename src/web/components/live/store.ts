"use client";
/**
 * One shared poller for every live widget on the page (thermometer, counters, chart refresher).
 * Polls /api/stats every 6 s while the tab is visible, and immediately when another tab
 * announces a completed donation through BroadcastChannel.
 */
import { useEffect, useSyncExternalStore } from "react";
import type { PublicStats } from "@/server/stats";

const CHANNEL = "fpk-live";
const INTERVAL_MS = 6000;

let state: PublicStats | null = null;
let previousCount: number | null = null;
let bumpAt = 0;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;
let channel: BroadcastChannel | null = null;

function emit() {
  for (const l of listeners) l();
}

async function refresh() {
  if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
  try {
    const res = await fetch("/api/stats", { cache: "no-store" });
    if (!res.ok) return;
    set((await res.json()) as PublicStats);
  } catch {
    /* offline: keep the last value */
  }
}

function set(next: PublicStats) {
  if (previousCount !== null && next.liveCount > previousCount) bumpAt = Date.now();
  previousCount = next.liveCount;
  state = next;
  emit();
}

function start() {
  if (timer) return;
  timer = setInterval(refresh, INTERVAL_MS);
  document.addEventListener("visibilitychange", refresh);
  if ("BroadcastChannel" in window) {
    channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = () => refresh();
  }
}

function stop() {
  if (timer) clearInterval(timer);
  timer = null;
  document.removeEventListener("visibilitychange", refresh);
  channel?.close();
  channel = null;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (listeners.size === 1) start();
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0) stop();
  };
}

/** Seeds the store with the server-rendered value so the first paint has real numbers. */
export function useLiveStats(initial: PublicStats): { stats: PublicStats; bumpAt: number } {
  if (state === null || initial.updatedAt > state.updatedAt) {
    state = initial;
    previousCount ??= initial.liveCount;
  }
  const stats = useSyncExternalStore(subscribe, () => state ?? initial, () => initial);
  const bump = useSyncExternalStore(subscribe, () => bumpAt, () => 0);
  return { stats, bumpAt: bump };
}

/** Tells the other open tabs (and this one) that a donation was just completed. */
export function announceDonation() {
  if ("BroadcastChannel" in window) {
    const c = new BroadcastChannel(CHANNEL);
    c.postMessage("donation");
    c.close();
  }
  void refresh();
}

/** Calls `cb` whenever the number of live donations grows. */
export function useOnNewDonation(cb: () => void, bumpAtValue: number) {
  useEffect(() => {
    if (bumpAtValue && Date.now() - bumpAtValue < 4000) cb();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bumpAtValue]);
}
