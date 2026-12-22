import * as fs from "node:fs";
import * as path from "node:path";

import { ArtifactSet } from "../models/ArtifactSet";

export class ArtifactDiscoveryService {
  static findForRun(runDirectory: string): ArtifactSet {
    const extractedDirectory = path.join(runDirectory, "extracted");

    const cypressPath = path.join(extractedDirectory, "cypress");

    const backendUnitPath = path.join(extractedDirectory, "backend-unit");

    const backendIntegrationPath = path.join(
      extractedDirectory,
      "backend-integration",
    );

    const frontendPath = path.join(extractedDirectory, "frontend");

    const runtimeMetadataPaths = this.findRuntimeMetadata(extractedDirectory);

    return {
      cypressPath,

      backendUnitPath: fs.existsSync(backendUnitPath) ? backendUnitPath : "",

      backendIntegrationPath: fs.existsSync(backendIntegrationPath)
        ? backendIntegrationPath
        : "",

      frontendPath: fs.existsSync(frontendPath) ? frontendPath : "",

      runtimeMetadataPaths,
    };
  }

  private static findRuntimeMetadata(directory: string): string[] {
    if (!fs.existsSync(directory)) {
      return [];
    }

    const metadataPaths: string[] = [];

    const entries = fs.readdirSync(directory, {
      withFileTypes: true,
    });

    for (const entry of entries) {
      const entryPath = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        metadataPaths.push(...this.findRuntimeMetadata(entryPath));
      } else if (entry.isFile()) {
        const isRuntimeMetadata = entry.name === "runtime-metadata.json";

        const isConsolidatedShardMetadata =
          path.basename(directory) === "runtime" &&
          entry.name.endsWith(".json");

        if (isRuntimeMetadata || isConsolidatedShardMetadata) {
          metadataPaths.push(entryPath);
        }
      }
    }

    return metadataPaths.sort();
  }
}
