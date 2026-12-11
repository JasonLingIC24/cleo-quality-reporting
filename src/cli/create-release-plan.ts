import * as fs from "node:fs";
import * as path from "node:path";
import { loadExecutionContext } from "../config/loadExecutionContext";
import { env } from "../config/env";

function main(): void {
  const releaseVersion = getReleaseVersion();
  const sourcePlan = findLatestReleasePlan();

  const outputPlan = path.join(
    "./release-plans",
    `release-test-plan-${releaseVersion}.json`,
  );

  if (fs.existsSync(outputPlan)) {
    throw new Error(`Release plan already exists: ${outputPlan}`);
  }

  const releasePlan = JSON.parse(fs.readFileSync(sourcePlan, "utf8"));

  releasePlan.releaseVersion = releaseVersion;

  releasePlan.githubRunId = env.github.sourceRunId;

  releasePlan.releaseDate =
    env.report.reportDate ?? new Date().toISOString().slice(0, 10);

  fs.writeFileSync(
    outputPlan,
    `${JSON.stringify(releasePlan, null, 2)}\n`,
    "utf8",
  );

  console.log(`Created ${outputPlan} from ${path.basename(sourcePlan)}`);
}

function getReleaseVersion(): string {
  const context = loadExecutionContext();

  if (context.releaseVersion) {
    return context.releaseVersion;
  }

  const version = process.argv[2];

  if (!version) {
    throw new Error("Usage: npm run create-release-plan -- v26.24.0");
  }

  console.log("");
  console.log("Create Release Plan");
  console.log("===================");
  console.log(`Release Version: ${context.releaseVersion ?? process.argv[2]}`);
  console.log("");

  return version;
}

function findLatestReleasePlan(): string {
  const releasePlansDir = "./release-plans";

  const plans = fs
    .readdirSync(releasePlansDir)
    .filter(
      (file) => file.startsWith("release-test-plan-") && file.endsWith(".json"),
    )
    .sort();

  if (plans.length === 0) {
    throw new Error("No existing release plans found");
  }

  return path.join(releasePlansDir, plans[plans.length - 1]);
}

main();
