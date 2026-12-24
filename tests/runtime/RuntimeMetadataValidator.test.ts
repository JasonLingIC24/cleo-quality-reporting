// @ts-ignore Node.js builtin types may not be included in this test environment.
import assert from "node:assert/strict";
// @ts-ignore Node.js builtin types may not be included in this test environment.
import test from "node:test";
// @ts-ignore Node.js builtin types may not be included in this test environment.
import * as fs from "node:fs";
// @ts-ignore Node.js builtin types may not be included in this test environment.
import * as os from "node:os";
// @ts-ignore Node.js builtin types may not be included in this test environment.
import * as path from "node:path";

import { RuntimeMetadataValidator } from "../../src/services/RuntimeMetadataValidator";
import { RuntimeMetadata } from "../../src/models/RuntimeMetadata";

function createMetadata(
  shardIndex: number,
  shardCount: number,
): RuntimeMetadata {
  const digest = `sha256:${"a".repeat(64)}`;

  return {
    schemaVersion: 1,
    runtime: {
      release: "runtime-test-v1",
      image: `example.com/runtime@${digest}`,
      digest,
    },
    execution: {
      repository: "Cleo-Systems/elevate-monorepo",
      runId: "123456",
      shardIndex,
      shardCount,
    },
  };
}

function withMetadataFiles(
  metadata: unknown[],
  callback: (paths: string[]) => void,
): void {
  const directory = fs.mkdtempSync(
    path.join(os.tmpdir(), "runtime-metadata-test-"),
  );

  try {
    const paths = metadata.map((item, index) => {
      const filePath = path.join(directory, `shard-${index}.json`);

      fs.writeFileSync(filePath, JSON.stringify(item), "utf8");

      return filePath;
    });

    callback(paths);
  } finally {
    fs.rmSync(directory, {
      recursive: true,
      force: true,
    });
  }
}

test("historical execution without runtime metadata is supported", () => {
  assert.equal(RuntimeMetadataValidator.validate([]), undefined);
});

test("single valid runtime metadata file is accepted", () => {
  withMetadataFiles([createMetadata(0, 1)], (paths) => {
    const result = RuntimeMetadataValidator.validate(paths);

    assert.equal(result?.runtime.release, "runtime-test-v1");
    assert.equal(result?.execution.shardCount, 1);
  });
});

test("matching runtime metadata across shards is accepted", () => {
  withMetadataFiles([createMetadata(0, 2), createMetadata(1, 2)], (paths) => {
    const result = RuntimeMetadataValidator.validate(paths);

    assert.equal(result?.runtime.release, "runtime-test-v1");
    assert.equal(result?.execution.shardCount, 2);
  });
});

test("conflicting runtime releases are rejected", () => {
  const first = createMetadata(0, 2);
  const second = createMetadata(1, 2);

  second.runtime.release = "runtime-test-v2";

  withMetadataFiles([first, second], (paths) => {
    assert.throws(
      () => RuntimeMetadataValidator.validate(paths),
      /Conflicting runtime metadata/,
    );
  });
});

test("conflicting image digests are rejected", () => {
  const first = createMetadata(0, 2);
  const second = createMetadata(1, 2);

  const digest = `sha256:${"b".repeat(64)}`;

  second.runtime.digest = digest;
  second.runtime.image = `example.com/runtime@${digest}`;

  withMetadataFiles([first, second], (paths) => {
    assert.throws(
      () => RuntimeMetadataValidator.validate(paths),
      /Conflicting runtime metadata/,
    );
  });
});

test("duplicate shard indices are rejected", () => {
  withMetadataFiles([createMetadata(0, 2), createMetadata(0, 2)], (paths) => {
    assert.throws(
      () => RuntimeMetadataValidator.validate(paths),
      /Duplicate runtime metadata shard index/,
    );
  });
});

test("incomplete shard coverage is rejected", () => {
  withMetadataFiles([createMetadata(0, 2)], (paths) => {
    assert.throws(
      () => RuntimeMetadataValidator.validate(paths),
      /Incomplete runtime metadata/,
    );
  });
});

test("unsupported schema versions are rejected", () => {
  const metadata = createMetadata(0, 1);

  metadata.schemaVersion = 99;

  withMetadataFiles([metadata], (paths) => {
    assert.throws(
      () => RuntimeMetadataValidator.validate(paths),
      /Invalid runtime metadata/,
    );
  });
});

test("invalid runtime metadata structure is rejected", () => {
  withMetadataFiles([{ invalid: true }], (paths) => {
    assert.throws(
      () => RuntimeMetadataValidator.validate(paths),
      /Invalid runtime metadata/,
    );
  });
});

test("invalid JSON is rejected", () => {
  const directory = fs.mkdtempSync(
    path.join(os.tmpdir(), "runtime-invalid-json-"),
  );

  try {
    const filePath = path.join(directory, "runtime-metadata.json");

    fs.writeFileSync(filePath, "{invalid-json", "utf8");

    assert.throws(() => RuntimeMetadataValidator.validate([filePath]));
  } finally {
    fs.rmSync(directory, {
      recursive: true,
      force: true,
    });
  }
});
