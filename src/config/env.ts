function getEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function getNumberEnv(name: string): number {
  const value = Number(getEnv(name));

  if (Number.isNaN(value)) {
    throw new Error(`Environment variable ${name} must be a number`);
  }

  return value;
}

function parseRepository(repository: string) {
  const [owner, repo] = repository.split("/");

  if (!owner || !repo) {
    throw new Error(`Invalid repository format: ${repository}`);
  }

  return { owner, repo };
}

export const env = {
  github: {
    token: getEnv("GITHUB_TOKEN"),

    sourceRepository: getEnv("SOURCE_REPOSITORY"),
    sourceRunId: getNumberEnv("SOURCE_RUN_ID"),
    sourceRunAttempt: getNumberEnv("SOURCE_RUN_ATTEMPT"),

    workflowName: getEnv("WORKFLOW_NAME"),
    branchName: getEnv("BRANCH_NAME"),
  },

  release: {
    version: getEnv("RELEASE_VERSION"),
  },

  nightly: {
    suiteName: getEnv("SUITE_NAME"),
  },

  report: {
    suiteName: getEnv("SUITE_NAME"),
    conclusion: getEnv("WORKFLOW_CONCLUSION"),
  },

  results: {
    backendIntegration: getEnv("BACKEND_INTEGRATION"),
    backendUnit: getEnv("BACKEND_UNIT"),
    frontend: getEnv("FRONTEND"),
    cypress: getEnv("CYPRESS"),
  },
} as const;

export const sourceRepo = parseRepository(env.github.sourceRepository);
