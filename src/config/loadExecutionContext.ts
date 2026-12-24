import { env } from "./env";
import { ExecutionContext, ReportType } from "./ExecutionContext";

export function loadExecutionContext(): ExecutionContext {
  return {
    reportType: (env.report.reportType ?? "nightly") as ReportType,

    sourceRepository:
      env.github.sourceRepository ?? "Cleo-Systems/elevate-monorepo",

    sourceRunId: env.github.sourceRunId,

    sourceRunAttempt: env.github.sourceRunAttempt ?? 1,

    sourceRunDate: env.github.sourceRunDate,

    workflowName: env.github.workflowName,

    workflowConclusion: env.github.workflowConclusion,

    suiteName: env.report.suiteName,

    releaseVersion: env.report.releaseVersion,
  };
}
