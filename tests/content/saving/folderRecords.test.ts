import { SavedFolderContents } from "../../../src/content/saving/folderContents";
import { FolderRecords } from "../../../src/content/saving/folderRecords";
import { SafeFileNamer } from "../../../src/content/saving/fileNamer";
import { TextRecordFile } from "../../../src/content/saving/recordFile";
import type { DownloadRecord } from "../../../src/content/saving/ports";
import { MemoryFolder, asFolder } from "../helpers";

const recordName = ".downloaded.txt";

const item = (id: string, extension = "jpg") => ({
  id,
  username: "a.lice",
  takenAt: 5,
  url: `https://cdn.example/x.${extension}`,
});

const open = (folder: MemoryFolder): Promise<DownloadRecord> =>
  new FolderRecords(
    new TextRecordFile(),
    new SavedFolderContents(),
    new SafeFileNamer(),
  ).open(asFolder(folder));

const recordText = (folder: MemoryFolder): Promise<string> =>
  folder.files.get(recordName)!.text();

describe("FolderRecords", () => {
  it("writes nothing for a folder with nothing in it", async () => {
    const folder = new MemoryFolder();
    const record = await open(folder);
    expect(record.has(item("1"))).toBe(false);
    expect(folder.files.size).toBe(0);
  });

  it("remembers an added file the next time it is opened", async () => {
    const folder = new MemoryFolder();
    const first = await open(folder);
    await first.add(item("1"));
    await first.add(item("2"));
    await expect(recordText(folder)).resolves.toBe("a.lice_5_1\na.lice_5_2\n");
    const second = await open(folder);
    expect(second.has(item("1"))).toBe(true);
    expect(second.has(item("3"))).toBe(false);
  });

  it("knows a file that is now served as another kind", async () => {
    const record = await open(new MemoryFolder());
    await record.add(item("1", "jpg"));
    expect(record.has(item("1", "heic"))).toBe(true);
  });

  it("does not write again for a file already recorded", async () => {
    const folder = new MemoryFolder();
    const record = await open(folder);
    await record.add(item("1"));
    const written = folder.files.get(recordName);
    await record.add(item("1"));
    expect(folder.files.get(recordName)).toBe(written);
  });

  it("records the files saved before there was a record, so they can be deleted", async () => {
    const folder = new MemoryFolder();
    folder.files.set("a.lice_5_1.jpg", new Blob(["x"]));
    await open(folder);
    folder.files.delete("a.lice_5_1.jpg");
    expect((await open(folder)).has(item("1"))).toBe(true);
  });

  it("leaves out unfinished files, hidden files and folders", async () => {
    const folder = new MemoryFolder();
    folder.files.set("a.lice_5_1.jpg", new Blob([]));
    folder.files.set(".DS_Store", new Blob(["x"]));
    await folder.getDirectoryHandle("a.lice_5_2.jpg");
    const record = await open(folder);
    expect(record.has(item("1"))).toBe(false);
    expect(record.has(item("2"))).toBe(false);
    expect(folder.files.has(recordName)).toBe(false);
  });

  it("reads a record edited by hand", async () => {
    const folder = new MemoryFolder();
    folder.files.set(recordName, new Blob(["a.lice_5_1\r\n\r\n a.lice_5_2"]));
    const record = await open(folder);
    expect(record.has(item("1"))).toBe(true);
    expect(record.has(item("2"))).toBe(true);
  });

  it("stops rather than starting the record again when it cannot be read", async () => {
    const error = new DOMException("no", "NotAllowedError");
    const folder = {
      getFileHandle: () => Promise.reject(error),
    } as unknown as MemoryFolder;
    await expect(open(folder)).rejects.toBe(error);
  });
});
