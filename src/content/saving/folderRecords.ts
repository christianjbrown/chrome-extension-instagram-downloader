import type { DownloadItem } from "../../shared/media";
import { fileStem } from "./fileStem";
import type {
  DownloadRecord,
  DownloadRecords,
  FileNamer,
  FolderContents,
  RecordFile,
} from "./ports";

// One account folder's record. It is written again after every new file, so
// a run that ends suddenly forgets nothing.
class FolderRecord implements DownloadRecord {
  constructor(
    private readonly folder: FileSystemDirectoryHandle,
    private readonly stems: Set<string>,
    private readonly file: RecordFile,
    private readonly namer: FileNamer,
  ) {}

  has(item: DownloadItem): boolean {
    return this.stems.has(this.stemFor(item));
  }

  async add(item: DownloadItem): Promise<void> {
    if (!this.has(item)) await this.addStems([this.stemFor(item)]);
  }

  async addStems(stems: readonly string[]): Promise<void> {
    for (const stem of stems) this.stems.add(stem);
    await this.file.write(this.folder, this.stems);
  }

  private stemFor(item: DownloadItem): string {
    return fileStem(this.namer.nameFor(item));
  }
}

// Opens a folder's record, adding any file in the folder that is not in it
// yet: one saved before there were records, say.
export class FolderRecords implements DownloadRecords {
  constructor(
    private readonly file: RecordFile,
    private readonly contents: FolderContents,
    private readonly namer: FileNamer,
  ) {}

  async open(folder: FileSystemDirectoryHandle): Promise<DownloadRecord> {
    const stems = new Set(await this.file.read(folder));
    const found = await this.contents.unrecorded(folder, stems);
    const record = new FolderRecord(folder, stems, this.file, this.namer);
    if (found.length > 0) await record.addStems(found);
    return record;
  }
}
