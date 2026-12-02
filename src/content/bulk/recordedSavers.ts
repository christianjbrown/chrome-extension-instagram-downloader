// Keeps an account's download record as its files are saved.
import type { DownloadItem } from "../../shared/media";
import {
  OUTCOME,
  type DownloadRecord,
  type DownloadRecords,
  type WriteOutcome,
} from "../saving/ports";
import type { ItemSaver, SaverLayers, SaverStarter } from "./ports";

// Records every file that ends up in the folder. A failed one is left out so
// the next run tries it again.
export class RecordingSaver implements ItemSaver {
  constructor(
    private readonly inner: ItemSaver,
    private readonly record: DownloadRecord,
  ) {}

  async save(
    folder: FileSystemDirectoryHandle,
    item: DownloadItem,
    signal: AbortSignal,
  ): Promise<WriteOutcome> {
    const outcome = await this.inner.save(folder, item, signal);
    if (outcome !== OUTCOME.failed) await this.record.add(item);
    return outcome;
  }
}

// Passes over a file saved once before, even when it has been deleted since.
export class UnrecordedOnlySaver implements ItemSaver {
  constructor(
    private readonly inner: ItemSaver,
    private readonly record: DownloadRecord,
  ) {}

  async save(
    folder: FileSystemDirectoryHandle,
    item: DownloadItem,
    signal: AbortSignal,
  ): Promise<WriteOutcome> {
    signal.throwIfAborted();
    return this.record.has(item)
      ? OUTCOME.skipped
      : this.inner.save(folder, item, signal);
  }
}

// Opens the account's record and gives the saver that goes with it.
export class RecordedSavers implements SaverStarter {
  constructor(
    private readonly records: DownloadRecords,
    private readonly saver: ItemSaver,
    private readonly layers: SaverLayers,
  ) {}

  async start(folder: FileSystemDirectoryHandle): Promise<ItemSaver> {
    return this.layers(this.saver, await this.records.open(folder));
  }
}
