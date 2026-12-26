import "@/engine/engineStatus.css";

import type { ReactElement } from "react";

import type { SteadyReport } from "@/engine/useEngineView";
import { messages } from "@/messages";

const COMPACT_COUNT = new Intl.NumberFormat("en-US", { notation: "compact" });

export function EngineStatus({ steady }: { readonly steady: SteadyReport | null }): ReactElement {
  return (
    <div className="engine-status bar" data-region="engine-status">
      {steady !== null && (
        <span title={messages.positionsStudied} data-is-final={steady.report.isFinal}>
          <i />
          {COMPACT_COUNT.format(steady.report.simulations)}
        </span>
      )}
    </div>
  );
}
