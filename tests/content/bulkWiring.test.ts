import { bulk } from "../../src/content/bulkWiring";
import { CONTENT_CONFIG } from "../../src/content/config";
import { SlideFiles } from "../../src/content/mediaFiles";
import { DomButtons } from "../../src/content/ui/buttons";
import { LargestVersionChooser } from "../../src/content/versionChooser";
import type { ContentEnvironment } from "../../src/content/wiring";
import { photo } from "../fixtures";
import {
  MemoryFolder,
  asFolder,
  errorText,
  fakeBridge,
  notifier,
  reporter,
  signal,
} from "./helpers";

const kept = "alice_1700000000_1_1.jpg";
const unwanted = "alice_1700000000_2_1.jpg";

function setup() {
  const stored: Record<string, unknown> = {};
  const environment = {
    window: {
      document,
      AbortController,
      fetch: () => Promise.resolve(new Response("image")),
    },
    storage: {
      get: () => Promise.resolve(stored),
      set: (items: Record<string, unknown>) => {
        Object.assign(stored, items);
        return Promise.resolve();
      },
    },
  } as unknown as ContentEnvironment;
  const parts = bulk({
    env: environment,
    config: CONTENT_CONFIG,
    // Runs every wait at once.
    scheduler: {
      after: (_ms, callback) => {
        queueMicrotask(callback);
        return () => undefined;
      },
    },
    bridge: fakeBridge({
      followingPage: () => ({ usernames: ["alice"], next: undefined }),
      postsPage: () => ({
        items: [photo("1"), photo("2")],
        cursor: undefined,
        total: 2,
      }),
    }),
    notifier: notifier(),
    buttons: new DomButtons(document),
    files: new SlideFiles(new LargestVersionChooser()),
    mediaUrls: () => true,
    errors: errorText(),
  });
  const root = new MemoryFolder();
  const run = {
    folder: asFolder(root),
    signal: signal(),
    reporter: reporter(),
  };
  return {
    root,
    following: () =>
      parts.following.run({ ...run, viewer: { id: "1", username: "me" } }),
    account: () =>
      parts.archiver.archive({ ...run, username: "alice", onlyNew: false }),
  };
}

const savedIn = (root: MemoryFolder): Map<string, Blob> =>
  root.folders.get("alice")!.files;

describe("a file deleted after it was downloaded", () => {
  it("stays deleted when the accounts followed are downloaded again", async () => {
    const { root, following } = setup();
    await following();
    expect(savedIn(root).has(unwanted)).toBe(true);
    savedIn(root).delete(unwanted);
    await following();
    expect(savedIn(root).has(unwanted)).toBe(false);
    expect(savedIn(root).has(kept)).toBe(true);
  });

  it("stays deleted when it came from downloading that account's posts", async () => {
    const { root, following, account } = setup();
    await account();
    savedIn(root).delete(unwanted);
    await following();
    expect(savedIn(root).has(unwanted)).toBe(false);
  });

  it("comes back when that account's posts are downloaded by name", async () => {
    const { root, following, account } = setup();
    await following();
    savedIn(root).delete(unwanted);
    await account();
    expect(savedIn(root).has(unwanted)).toBe(true);
  });
});
