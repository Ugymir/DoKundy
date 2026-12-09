"use client";

import { useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

/** Skryje obsah po zadaném okamžiku (kontrola v prohlížeči – statické stránky se nepřegenerují). */
export default function HideAfter({ until, children }: { until: string; children: React.ReactNode }) {
  const expired = useSyncExternalStore(
    noopSubscribe,
    () => Date.now() >= new Date(until).getTime(),
    () => false,
  );
  return expired ? null : <>{children}</>;
}
