export interface RuntimeMetadata {
  schemaVersion: number;

  runtime: {
    release: string;
    image: string;
    digest: string;
  };

  execution: {
    repository: string;
    runId: string;
    shardIndex: number;
    shardCount: number;
  };
}
