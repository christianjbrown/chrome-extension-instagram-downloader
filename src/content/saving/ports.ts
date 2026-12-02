// The ways files are saved, as the rest of the content script sees them.
import type { DownloadItem } from "../../shared/media";

/** What came of writing one file, by name. */
export const OUTCOME = {
  saved: "saved",
  skipped: "skipped",
  failed: "failed",
} as const;

export type WriteOutcome = (typeof OUTCOME)[keyof typeof OUTCOME];

export interface ItemWriter {
  exists(
    folder: FileSystemDirectoryHandle,
    item: DownloadItem,
  ): Promise<boolean>;
  write(
    folder: FileSystemDirectoryHandle,
    item: DownloadItem,
  ): Promise<WriteOutcome>;
}

export type FetchBlob = (url: string) => Promise<Blob>;

export interface ItemDownloader {
  download(item: DownloadItem): Promise<void>;
}

export interface FileNamer {
  nameFor(item: DownloadItem): string;
}

export interface FolderSource {
  pick(chooseAgain?: boolean): Promise<FileSystemDirectoryHandle>;
}

export interface FolderStore {
  get(): Promise<FileSystemDirectoryHandle | undefined>;
  set(folder: FileSystemDirectoryHandle): Promise<void>;
}

/** What the folder chooser is opened with. */
export interface PickerOptions {
  readonly id: string;
  readonly mode: "readwrite";
  readonly startIn: "downloads";
}

/** Opens a folder chooser and hands back the folder picked. */
export interface DirectoryChooser {
  show(options: PickerOptions): Promise<FileSystemDirectoryHandle>;
}

/** Which files have ever been saved into one folder, deleted since or not. */
export interface DownloadRecord {
  has(item: DownloadItem): boolean;
  add(item: DownloadItem): Promise<void>;
}

export interface DownloadRecords {
  open(folder: FileSystemDirectoryHandle): Promise<DownloadRecord>;
}

/** Where a folder's record is kept, as file names without their extensions. */
export interface RecordFile {
  /** Nothing when the folder has no record yet. */
  read(folder: FileSystemDirectoryHandle): Promise<string[]>;
  write(
    folder: FileSystemDirectoryHandle,
    stems: Iterable<string>,
  ): Promise<void>;
}

export interface FolderContents {
  /** The saved files in the folder that are not recorded yet, without extensions. */
  unrecorded(
    folder: FileSystemDirectoryHandle,
    recorded: ReadonlySet<string>,
  ): Promise<string[]>;
}
