import { GitHubArtifactDownloader } from "../github/GitHubArtifactDownloader";
import { ArtifactExtractor } from "../github/ArtifactExtractor";
import { ArtifactDiscoveryService } from "../services/ArtifactDiscoveryService";
import { MochawesomeParser } from "../parsers/mochawesome/MochawesomeParser";
import { BackendUnitAdapter } from "../parsers/backend-unit/BackendUnitAdapter";
import { BackendIntegrationAdapter } from "../parsers/backend-integration/BackendIntegrationAdapter";
import { FrontendCoverageAdapter } from "../parsers/frontend/FrontendCoverageAdapter";
import { ArtifactPaths } from "../services/ArtifactPaths";
import { QualityReportFactory } from "../factories/QualityReportFactory";
import { TeamsSummaryGenerator } from "../reports/teams/TeamsSummaryGenerator";
import { parseRepository } from "../github/parseRepository";
import { loadExecutionContext } from "../config/loadExecutionContext";

async function main(): Promise<void> {
  //
  // Load Execution Context
  //
  const context = loadExecutionContext();
  const repository = parseRepository(context.sourceRepository);

  const runId = context.sourceRunId ?? Number(process.argv[2]);

  if (!runId) {
    throw new Error("Usage: npm run nightly-report -- <github-run-id>");
  }

  console.log("");
  console.log("Teams Summary Report");
  console.log("====================");
  console.log(`Repository : ${repository.owner}/${repository.repo}`);
  console.log(`Run ID : ${runId}`);
  console.log(`Workflow : ${context.workflowName ?? "N/A"}`);
  console.log(`Conclusion : ${context.workflowConclusion ?? "N/A"}`);
  console.log("");

  //
  // Download Artifacts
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

  //
  // Parse Cypress Results
  //

  const cypress = await new MochawesomeParser().parse(
    ArtifactPaths.mochawesome(artifacts),
    "./artifacts/screenshots",
  );

  //
  // Parse Backend Unit Results
  //

  const backendUnit = new BackendUnitAdapter().parse(artifacts.backendUnitPath);

  //
  // Parse Backend Integration Results
  //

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
  // Build Quality Report
  //

  const report = QualityReportFactory.create(
    cypress,
    backendUnit,
    backendIntegration,
    frontendCoverage,
  );

  //
  // Generate Teams Summary
  //

  const generator = new TeamsSummaryGenerator();

  await generator.generate(report);

  console.log("✓ Teams summary generated");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
