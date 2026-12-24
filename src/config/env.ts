import "dotenv/config";

function getEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function getOptionalEnv(name: string): string | undefined {
  return process.env[name];
}

function getNumberEnv(name: string): number {
  const value = Number(getEnv(name));

  if (Number.isNaN(value)) {
    throw new Error(`Environment variable ${name} must be a number`);
  }

  return value;
}

function getOptionalNumberEnv(name: string): number | undefined {
  const value = process.env[name];

  if (!value) {
    return undefined;
  }

  const parsed = Number(value);

  if (Number.isNaN(parsed)) {
    throw new Error(`Environment variable ${name} must be a number`);
  }

  return parsed;
}

function parseRepository(repository: string) {
  const [owner, repo] = repository.split("/");

  if (!owner || !repo) {
    throw new Error(`Invalid repository format: ${repository}`);
  }

  return {
    owner,
    repo,
  };
}

export const env = {
  github: {
    token: getEnv("GITHUB_TOKEN"),

    sourceRepository: getOptionalEnv("SOURCE_REPOSITORY"),

    sourceRunId: getOptionalNumberEnv("SOURCE_RUN_ID"),

    sourceRunAttempt: getOptionalNumberEnv("SOURCE_RUN_ATTEMPT"),

    sourceRunDate: getOptionalEnv("SOURCE_RUN_DATE"),

    workflowName: getOptionalEnv("WORKFLOW_NAME"),

    workflowConclusion: getOptionalEnv("WORKFLOW_CONCLUSION"),

    branchName: getOptionalEnv("BRANCH_NAME"),
  },

  report: {
    reportDate: getOptionalEnv("REPORT_DATE"),

    reportType: getOptionalEnv("REPORT_TYPE"),

    suiteName: getOptionalEnv("SUITE_NAME"),

    releaseVersion: getOptionalEnv("RELEASE_VERSION"),
  },

  confluence: {
    baseUrl: getOptionalEnv("ATLASSIAN_BASE_URL"),

    email: getOptionalEnv("ATLASSIAN_EMAIL"),

    apiToken: getOptionalEnv("ATLASSIAN_API_TOKEN"),

    spaceKey: getOptionalEnv("ATLASSIAN_SPACE_KEY"),

    nightlyParentPageId: getEnv("CONFLUENCE_NIGHTLY_PARENT_PAGE_ID"),

    releaseParentPageId: getEnv("CONFLUENCE_RELEASE_PARENT_PAGE_ID"),
  },

  platform: {
    githubActions: process.env.GITHUB_ACTIONS === "true",
  },
} as const;

export const sourceRepo = parseRepository(
  env.github.sourceRepository ?? "Cleo-Systems/elevate-monorepo",
);
