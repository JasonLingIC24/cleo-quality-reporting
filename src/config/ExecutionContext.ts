export type ReportType = "nightly" | "release" | "teams" | "test-summary";

export interface ExecutionContext {
  reportType: ReportType;

  sourceRepository: string;

  sourceRunId?: number;
  sourceRunAttempt: number;
  sourceRunDate?: string;

  workflowName?: string;
  workflowConclusion?: string;

  suiteName?: string;
  releaseVersion?: string;
}
