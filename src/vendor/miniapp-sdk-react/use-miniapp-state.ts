import type { MiniAppClient, MiniAppState } from "@digesty/miniapp-sdk";
import { useSyncExternalStore } from "react";

export function useMiniAppState(client: MiniAppClient): MiniAppState {
  return useSyncExternalStore(
    (cb) => client.subscribe(cb),
    () => client.getState(),
    () => client.getState(),
  );
}
