import { GitHubRepository } from "./models/GitHubRepository";

export function parseRepository(repository: string): GitHubRepository {
  const [owner, repo] = repository.split("/");

  if (!owner || !repo) {
    throw new Error(`Invalid repository format: ${repository}`);
  }

  return {
    owner,
    repo,
  };
}
