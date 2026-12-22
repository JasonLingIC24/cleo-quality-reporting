export interface ArtifactSet {
  cypressPath: string;
  backendUnitPath: string;
  backendIntegrationPath: string;
  frontendPath: string;

  // Optional runtime metadata files discovered in Cypress artifacts.
  // Supports historical runs without metadata and multiple shards.
  runtimeMetadataPaths?: string[];
}
