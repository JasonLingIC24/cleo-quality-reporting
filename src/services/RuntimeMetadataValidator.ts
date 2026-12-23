import { RuntimeMetadata } from "../models/RuntimeMetadata";
import { RuntimeMetadataParser } from "../parsers/runtime/RuntimeMetadataParser";

export class RuntimeMetadataValidator {
  static validate(metadataPaths: string[]): RuntimeMetadata | undefined {
    if (metadataPaths.length === 0) {
      return undefined;
    }

    const metadata = metadataPaths.map((filePath) =>
      RuntimeMetadataParser.parse(filePath),
    );

    const reference = metadata[0];

    const shardIndices = new Set<number>();

    for (const current of metadata) {
      const shardIndex = current.execution.shardIndex;

      if (shardIndices.has(shardIndex)) {
        throw new Error(
          `Duplicate runtime metadata shard index detected: ${shardIndex}`,
        );
      }

      shardIndices.add(shardIndex);
    }

    for (const current of metadata.slice(1)) {
      if (
        current.runtime.release !== reference.runtime.release ||
        current.runtime.digest !== reference.runtime.digest ||
        current.runtime.image !== reference.runtime.image
      ) {
        throw new Error(
          `Conflicting runtime metadata detected: ` +
            `${reference.runtime.release} (${reference.runtime.digest}) ` +
            `vs ${current.runtime.release} (${current.runtime.digest})`,
        );
      }

      if (
        current.execution.repository !== reference.execution.repository ||
        current.execution.runId !== reference.execution.runId ||
        current.execution.shardCount !== reference.execution.shardCount
      ) {
        throw new Error(
          "Inconsistent execution context detected across runtime metadata files",
        );
      }
    }

    //
    // Validate Complete Shard Coverage
    //

    const expectedShardCount = reference.execution.shardCount;

    if (shardIndices.size !== expectedShardCount) {
      throw new Error(
        `Incomplete runtime metadata: expected ${expectedShardCount} shards, ` +
          `found ${shardIndices.size}`,
      );
    }

    return reference;
  }
}
