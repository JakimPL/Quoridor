import { useEffect, useEffectEvent, useState } from "react";

import { AnalysisChannel, type AnalysisSubject } from "@/api/analysisChannel";
import { deeperReport, type EngineReport } from "@/engine/report";
import { FIRST_PLAYER } from "@/game/player";
import { referenceKey, type PositionReference } from "@/game/session";

export interface Analysis {
  readonly report: EngineReport | null;
  readonly isConnected: boolean;
}

type Reports = ReadonlyMap<string, EngineReport>;
type EvaluationListener = (reference: PositionReference, firstPlayerChance: number) => void;

export function useAnalysis(
  request: AnalysisSubject<PositionReference> | null,
  onEvaluated: EvaluationListener,
): Analysis {
  const [reports, setReports] = useState<Reports>(() => new Map());
  const [isConnected, setIsConnected] = useState(true);
  const [channel] = useState(
    () =>
      new AnalysisChannel<PositionReference>(analysisAddress(), {
        onReport: (reference, report) => {
          setReports((known) => rememberReport(known, referenceKey(reference), report));
          onEvaluated(reference, report.chances[FIRST_PLAYER]);
        },
        onConnectionChange: setIsConnected,
      }),
  );
  const key = request === null ? null : referenceKey(request.reference);
  const report = key === null ? null : (reports.get(key) ?? null);
  const isFinished = report?.isFinal ?? false;

  const analyze = useEffectEvent(() => {
    if (request !== null) channel.analyze(request);
  });

  useEffect(() => {
    if (key === null) channel.stop();
    else if (!isFinished) analyze();
  }, [channel, key, isFinished]);

  useEffect(
    () => () => {
      channel.stop();
    },
    [channel],
  );

  return { report, isConnected: request === null || isConnected };
}

function rememberReport(known: Reports, key: string, report: EngineReport): Reports {
  return new Map(known).set(key, deeperReport(known.get(key), report));
}

function analysisAddress(): string {
  const address = new URL("/api/analysis", window.location.href);
  address.protocol = address.protocol === "https:" ? "wss:" : "ws:";
  return address.href;
}
