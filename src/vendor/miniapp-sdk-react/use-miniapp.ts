import { useContext } from "react";
import { MiniAppContext } from "./provider";
import { useMiniAppState } from "./use-miniapp-state";

export function useMiniApp() {
  const context = useContext(MiniAppContext);
  if (context === null) {
    throw new Error("useMiniApp must be used within a MiniAppProvider");
  }

  const state = useMiniAppState(context.client);

  return {
    client: context.client,
    state,
    ready: context.ready,
    isBootstrapping: context.isBootstrapping,
    retryBootstrap: context.retryBootstrap,
  };
}
