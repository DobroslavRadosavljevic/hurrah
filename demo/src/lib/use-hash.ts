import { useSyncExternalStore } from "react";

const subscribe = (change: () => void) => {
  addEventListener("hashchange", change);
  return () => {
    removeEventListener("hashchange", change);
  };
};

/** The URL hash without `#`: the selected preset, so a link opens it. */
export const useHash = (): string => useSyncExternalStore(subscribe, () => location.hash.slice(1));
