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
  releasePlan.releaseDate = new Date().toISOString().slice(0, 10);

  const sourceRunId = process.env.SOURCE_RUN_ID;

  if (sourceRunId) {
    const runId = Number(sourceRunId);

    if (!Number.isSafeInteger(runId) || runId <= 0) {
      throw new Error(`Invalid SOURCE_RUN_ID: ${sourceRunId}`);
    }

    releasePlan.githubRunId = runId;
  } else {
    releasePlan.githubRunId = "";
  }

  fs.writeFileSync(
    outputPlan,
    `${JSON.stringify(releasePlan, null, 2)}\n`,
    "utf8",
  );

  console.log(`Created ${outputPlan} from ${path.basename(sourcePlan)}`);
}

function getReleaseVersion(): string {
  const version = process.env.RELEASE_VERSION ?? process.argv[2];

  if (!version) {
    throw new Error(
      "Release version is required. Set RELEASE_VERSION or run: npm run create-release-plan -- v26.25.7",
    );
  }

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
