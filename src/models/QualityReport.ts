import { TestRun } from "./TestRun";
import { TestSuiteRun } from "./TestSuiteRun";
import { CoverageSummary } from "./CoverageSummary";
import { ReleaseAssessment } from "./ReleaseAssessment";
import { ManualRegressionRun } from "./ManualRegressionRun";
import { ReleaseTestPlan } from "./ReleaseTestPlan";
import { TestPlanProgress } from "./TestPlanProgress";
import { WorkbookStatus } from "./WorkbookStatus";
import { OwnerProgress } from "./OwnerProgress";
import { RuntimeMetadata } from "./RuntimeMetadata";

export interface QualityReport {
  executionDate: string;

  cypress: TestRun;

  backendUnit: TestSuiteRun;

  backendIntegration: TestSuiteRun;

  frontendCoverage: CoverageSummary;

  manualRegression: ManualRegressionRun[];

  releaseTestPlan?: ReleaseTestPlan;

  assessment?: ReleaseAssessment;

  testPlanProgress?: TestPlanProgress;

  workbookStatuses?: WorkbookStatus[];

  ownerProgress?: OwnerProgress[];

  /**
   * Runtime metadata associated with the Cypress execution.
   *
   * Optional because historical executions may not contain
   * runtime-metadata.json.
   *
   * This information is for execution traceability only.
   * It does not influence test results or release assessments.
   */
  runtimeMetadata?: RuntimeMetadata;
}
