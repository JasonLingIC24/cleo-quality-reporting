import "dotenv/config";
import { MochawesomeParser } from "../parsers/mochawesome/MochawesomeParser";
import { ArtifactDiscoveryService } from "../services/ArtifactDiscoveryService";
import { ArtifactPaths } from "../services/ArtifactPaths";
import { ArtifactExtractor } from "../github/ArtifactExtractor";
import { GitHubArtifactDownloader } from "../github/GitHubArtifactDownloader";
import { BackendUnitAdapter } from "../parsers/backend-unit/BackendUnitAdapter";
import { BackendIntegrationAdapter } from "../parsers/backend-integration/BackendIntegrationAdapter";
import { FrontendCoverageAdapter } from "../parsers/frontend/FrontendCoverageAdapter";
import { QualityReportFactory } from "../factories/QualityReportFactory";
import { ManagementReportGenerator } from "../reports/management/ManagementReportGenerator";
import { ManualWorkbookDiscoveryService } from "../services/ManualWorkbookDiscoveryService";
import { ManualRegressionWorkbookAdapter } from "../parsers/manual-regression/ManualRegressionWorkbookAdapter";
import { ReleaseTestPlanAdapter } from "../adapters/ReleaseTestPlanAdapter";
import { TestPlanProgressCalculator } from "../services/TestPlanProgressCalculator";
import { WorkbookStatusCalculator } from "../services/WorkbookStatusCalculator";
import { OwnerProgressCalculator } from "../services/OwnerProgressCalculator";
import { ConfluencePagePublisher } from "../confluence/ConfluencePagePublisher";
import { ConfluencePageIds } from "../confluence/ConfluencePageIds";
import { loadExecutionContext } from "../config/loadExecutionContext";
import { parseRepository } from "../github/parseRepository";
import { RuntimeMetadataValidator } from "../services/RuntimeMetadataValidator";
import { env } from "../config/env";

async function main(): Promise<void> {
  const context = loadExecutionContext();
  const repository = parseRepository(context.sourceRepository);

  //
  // Load Release Test Plan
  //

  const releaseTestPlan = ReleaseTestPlanAdapter.load(getReleasePlanPath());

  const runId = releaseTestPlan.githubRunId;

  console.log("");
  console.log("Release Report");
  console.log("==============");
  console.log(`Report Type         : ${context.reportType}`);
  console.log(`Repository          : ${context.sourceRepository ?? "N/A"}`);
  console.log(`Release Version     : ${releaseTestPlan.releaseVersion}`);
  console.log(`Release Date        : ${releaseTestPlan.releaseDate}`);
  console.log(`GitHub Run Id       : ${runId}`);
  console.log(`Workflow Conclusion : ${context.workflowConclusion ?? "N/A"}`);
  console.log("");

  //
  // Download GitHub Artifacts
  //

  const downloader = new GitHubArtifactDownloader();

  await downloader.downloadArtifactsForRun(repository, runId);

  //
  // Determine Run Cache Directory
  //

  const runDirectory = downloader.getCurrentRunDirectory(releaseTestPlan);

  //
  // Extract Artifacts
  //

  new ArtifactExtractor().extract(runDirectory);

  //
  // Discover Artifacts
  //

  const artifacts = ArtifactDiscoveryService.findForRun(runDirectory);

  //
  // Validate Cypress Runtime Metadata
  //

  const runtimeMetadata = RuntimeMetadataValidator.validate(
    artifacts.runtimeMetadataPaths ?? [],
  );

  if (runtimeMetadata) {
    console.log("✓ Cypress Runtime Metadata Validated");
    console.log(`Runtime Release : ${runtimeMetadata.runtime.release}`);
    console.log(`Runtime Digest  : ${runtimeMetadata.runtime.digest}`);
    console.log(`Runtime Run ID  : ${runtimeMetadata.execution.runId}`);
  } else {
    console.log(
      "ℹ Cypress runtime metadata unavailable (historical execution)",
    );
  }

  //
  // Parse Cypress Results
  //

  const parser = new MochawesomeParser();

  const run = await parser.parse(
    ArtifactPaths.mochawesome(artifacts),
    "./artifacts/screenshots",
  );

  //
  // Parse Backend Results
  //

  const backendUnit = new BackendUnitAdapter().parse(artifacts.backendUnitPath);

  const backendIntegration = new BackendIntegrationAdapter().parse(
    artifacts.backendIntegrationPath,
  );

  //
  // Parse Frontend Coverage
  //

  const frontendCoverage = new FrontendCoverageAdapter().parse(
    artifacts.frontendPath,
  );

  //
  // Parse Manual Regression Workbooks
  //

  const workbookPaths =
    ManualWorkbookDiscoveryService.findForReleasePlan(releaseTestPlan);

  const manualAdapter = new ManualRegressionWorkbookAdapter();

  const manualRegression = await Promise.all(
    workbookPaths.map((path) => manualAdapter.parse(path)),
  );

  //
  // Calculate Progress
  //

  const testPlanProgress = TestPlanProgressCalculator.calculate(
    releaseTestPlan,
    manualRegression,
  );

  const workbookStatuses = WorkbookStatusCalculator.calculate(
    releaseTestPlan,
    manualRegression,
  );

  const ownerProgress = OwnerProgressCalculator.calculate(workbookStatuses);

  //
  // Build Quality Report
  //

  const qualityReport = QualityReportFactory.create(
    run,
    backendUnit,
    backendIntegration,
    frontendCoverage,
    manualRegression,
    releaseTestPlan,
    testPlanProgress,
    workbookStatuses,
    ownerProgress,
    runtimeMetadata,
  );

  //
  // Generate Report
  //

  const managementGenerator = new ManagementReportGenerator();

  const reportDate = new Date(env.report.reportDate ?? Date.now());

  await managementGenerator.generate(qualityReport, reportDate);

  console.log("✓ Release report generated");

  //
  // Publish To Confluence
  //

  const publisher = new ConfluencePagePublisher();

  await publisher.publishMarkdown(
    "Release Readiness Report",
    "./reports/management/regression-summary.md",
  );

  await publisher.publishHistoricalMarkdown(
    `Release Readiness Report - ${releaseTestPlan.releaseVersion}`,
    ConfluencePageIds.releaseParentPageId,
    "./reports/management/regression-summary.md",
  );

  console.log("✓ Confluence pages published");
}

function getReleasePlanPath(): string {
  const version = env.report.releaseVersion ?? process.argv[2];

  if (!version) {
    throw new Error(
      "Release version is required. Set RELEASE_VERSION or run: npm run release-report -- v26.24.0",
    );
  }

  if (version.endsWith(".json")) {
    return version;
  }

  return `./release-plans/release-test-plan-${version}.json`;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
