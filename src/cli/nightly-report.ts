import "dotenv/config";
import { GitHubArtifactDownloader } from "../github/GitHubArtifactDownloader";
import { ArtifactExtractor } from "../github/ArtifactExtractor";
import { ArtifactDiscoveryService } from "../services/ArtifactDiscoveryService";
import { ArtifactPaths } from "../services/ArtifactPaths";
import { MochawesomeParser } from "../parsers/mochawesome/MochawesomeParser";
import { BackendUnitAdapter } from "../parsers/backend-unit/BackendUnitAdapter";
import { BackendIntegrationAdapter } from "../parsers/backend-integration/BackendIntegrationAdapter";
import { FrontendCoverageAdapter } from "../parsers/frontend/FrontendCoverageAdapter";
import { FailureInvestigationReportGenerator } from "../reports/failure-investigation/FailureInvestigationReportGenerator";
import { NightlyHealthSummary } from "../reports/failure-investigation/models/NightlyHealthSummary";
import { loadExecutionContext } from "../config/loadExecutionContext";
import { parseRepository } from "../github/parseRepository";
import { RuntimeMetadataValidator } from "../services/RuntimeMetadataValidator";
import { WeeklyInvestigationPublisher } from "../confluence/WeeklyInvestigationPublisher";
import { ConfluencePagePublisher } from "../confluence/ConfluencePagePublisher";

type NightlyReportMode = "results" | "investigation";

function getReportMode(): NightlyReportMode {
  const mode = process.argv
    .find((arg) => arg.startsWith("--mode="))
    ?.split("=")[1];

  if (!mode) {
    return "investigation";
  }

  if (mode !== "results" && mode !== "investigation") {
    throw new Error(
      `Invalid report mode: ${mode}. Expected results or investigation.`,
    );
  }

  return mode;
}

async function main(): Promise<void> {
  const context = loadExecutionContext();
  const mode = getReportMode();
  const repository = parseRepository(context.sourceRepository);

  const runId = context.sourceRunId ?? Number(process.argv[2]);

  if (!runId) {
    throw new Error("Usage: npm run nightly-report -- <github-run-id>");
  }

  console.log("");
  console.log("Nightly Report");
  console.log("==============");
  console.log(`Mode                : ${mode}`);
  console.log(`Report Type         : ${context.reportType}`);
  console.log(`Repository          : ${context.sourceRepository}`);
  console.log(`Run Id              : ${runId}`);
  console.log(`Run Attempt         : ${context.sourceRunAttempt}`);
  console.log(`Suite Name          : ${context.suiteName ?? "N/A"}`);
  console.log(`Workflow Conclusion : ${context.workflowConclusion ?? "N/A"}`);
  console.log("");

  //
  // Download Nightly Artifacts
  //
  const downloader = new GitHubArtifactDownloader();

  const runDirectory = await downloader.downloadArtifactsForRun(
    repository,
    runId,
  );
  //
  // Extract Artifacts
  //

  new ArtifactExtractor().extract(runDirectory);

  //
  // Discover Artifacts
  //

  const artifacts = ArtifactDiscoveryService.findForRun(runDirectory);

  console.log("");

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

  if (!artifacts.cypressPath) {
    throw new Error(
      "⚠ Cypress artifact not found. Nightly report cannot be generated.",
    );
  }

  console.log("✓ Cypress Artifact Found");

  console.log(
    artifacts.backendUnitPath
      ? "✓ Backend Unit Artifact Found"
      : "⚠ Backend Unit Artifact Missing",
  );

  console.log(
    artifacts.backendIntegrationPath
      ? "✓ Backend Integration Artifact Found"
      : "⚠ Backend Integration Artifact Missing",
  );

  console.log(
    artifacts.frontendPath
      ? "✓ Frontend Coverage Artifact Found"
      : "⚠ Frontend Coverage Artifact Missing",
  );

  console.log("");

  //
  // Parse Cypress Results
  //

  const mochawesomeParser = new MochawesomeParser();

  const testRun = await mochawesomeParser.parse(
    ArtifactPaths.mochawesome(artifacts),
    "./artifacts/screenshots",
  );

  const backendUnit = new BackendUnitAdapter().parse(artifacts.backendUnitPath);

  const backendIntegration = new BackendIntegrationAdapter().parse(
    artifacts.backendIntegrationPath,
  );

  const frontendCoverage = new FrontendCoverageAdapter().parse(
    artifacts.frontendPath,
  );

  //
  // Build Health Summary
  //

  const healthSummary: NightlyHealthSummary = {
    cypress: {
      total: testRun.totalTests,
      passed: testRun.passed,
      failed: testRun.failed,
      skipped: testRun.skipped,
    },

    backendUnit: {
      total: backendUnit.total,
      passed: backendUnit.passed,
      failed: backendUnit.failed,
      skipped: backendUnit.skipped,
    },

    backendIntegration: {
      total: backendIntegration.total,
      passed: backendIntegration.passed,
      failed: backendIntegration.failed,
      skipped: backendIntegration.skipped,
    },

    frontendCoverage: {
      lines: frontendCoverage.lines,
      statements: frontendCoverage.statements,
      functions: frontendCoverage.functions,
      branches: frontendCoverage.branches,
    },
  };

  //
  // Generate Report
  //

  const generator = new FailureInvestigationReportGenerator();

  await generator.generate(testRun, healthSummary, runtimeMetadata);

  console.log("✓ Failure investigation report generated");

  //
  // Publish Weekly Investigation Workspace
  //
  //
  // Publish Report
  //

  if (mode === "results") {
    const publisher = new ConfluencePagePublisher();

    await publisher.publishMarkdown(
      "Latest Nightly Results",
      "./reports/failure-investigation/index.md",
    );

    console.log("✓ Latest nightly results published to Confluence");
  } else {
    const publisher = new WeeklyInvestigationPublisher();

    if (!context.sourceRunDate) {
      throw new Error(
        "SOURCE_RUN_DATE is required for investigation publishing",
      );
    }

    const sourceRunDate = new Date(context.sourceRunDate);

    if (Number.isNaN(sourceRunDate.getTime())) {
      throw new Error(`Invalid SOURCE_RUN_DATE: ${context.sourceRunDate}`);
    }

    const investigationPageId = await publisher.ensureInvestigationPage(
      runId,
      sourceRunDate,
    );

    const publishedPages =
      await publisher.publishInvestigationReports(investigationPageId);

    await publisher.publishInvestigationSummary(
      investigationPageId,
      publishedPages,
    );

    console.log("✓ Investigation workspace published to Confluence");
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
