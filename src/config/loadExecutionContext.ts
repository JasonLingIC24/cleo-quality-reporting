import { ExecutionContext, ReportType } from "./ExecutionContext";

export function loadExecutionContext(): ExecutionContext {
  return {
    reportType: (process.env.REPORT_TYPE ?? "nightly") as ReportType,

    sourceRepository:
      process.env.SOURCE_REPOSITORY ??
      `${process.env.GITHUB_OWNER}/${process.env.GITHUB_REPO}`,

    sourceRunId: process.env.SOURCE_RUN_ID
      ? Number(process.env.SOURCE_RUN_ID)
      : undefined,

    sourceRunAttempt: Number(process.env.SOURCE_RUN_ATTEMPT ?? 1),

    workflowName: process.env.WORKFLOW_NAME,

    workflowConclusion: process.env.WORKFLOW_CONCLUSION,

    suiteName: process.env.SUITE_NAME,

    releaseVersion: process.env.RELEASE_VERSION,
  };
}
