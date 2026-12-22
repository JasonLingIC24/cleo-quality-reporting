import * as fs from "node:fs";

import { RuntimeMetadata } from "../../models/RuntimeMetadata";

export class RuntimeMetadataParser {
  static parse(filePath: string): RuntimeMetadata {
    const content = fs.readFileSync(filePath, "utf8");

    const data: unknown = JSON.parse(content);

    if (!this.isRuntimeMetadata(data)) {
      throw new Error(`Invalid runtime metadata: ${filePath}`);
    }

    return data;
  }

  private static isRuntimeMetadata(value: unknown): value is RuntimeMetadata {
    if (!this.isObject(value)) {
      return false;
    }

    if (value.schemaVersion !== 1) {
      return false;
    }

    const runtime = value.runtime;
    const execution = value.execution;

    if (!this.isObject(runtime) || !this.isObject(execution)) {
      return false;
    }

    if (
      !this.isNonEmptyString(runtime.release) ||
      !this.isNonEmptyString(runtime.image) ||
      !this.isNonEmptyString(runtime.digest)
    ) {
      return false;
    }

    if (
      !this.isNonEmptyString(execution.repository) ||
      !this.isNonEmptyString(execution.runId)
    ) {
      return false;
    }

    if (
      !Number.isInteger(execution.shardIndex) ||
      !Number.isInteger(execution.shardCount)
    ) {
      return false;
    }

    const shardIndex = execution.shardIndex as number;
    const shardCount = execution.shardCount as number;

    if (shardCount < 1 || shardIndex < 0 || shardIndex >= shardCount) {
      return false;
    }

    return true;
  }

  private static isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }

  private static isNonEmptyString(value: unknown): value is string {
    return typeof value === "string" && value.trim().length > 0;
  }
}
