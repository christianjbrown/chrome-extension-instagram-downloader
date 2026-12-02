import { unlessMissing } from "./missing";
import type { RecordFile } from "./ports";

// Hidden on a Mac, so clearing out a folder in Finder leaves it behind.
const recordFileName = ".downloaded.txt";

const lineBreak = "\n";

const asText = (stems: Iterable<string>): string =>
  Array.from(stems, (stem) => stem + lineBreak).join("");

const asStems = (text: string): string[] =>
  text
    .split(lineBreak)
    .map((line) => line.trim())
    .filter((line) => line !== "");

// One file per line, so a line can be taken out by hand to have that file
// downloaded again.
export class TextRecordFile implements RecordFile {
  read(folder: FileSystemDirectoryHandle): Promise<string[]> {
    return unlessMissing(async () => {
      const handle = await folder.getFileHandle(recordFileName);
      return asStems(await (await handle.getFile()).text());
    }, []);
  }

  async write(
    folder: FileSystemDirectoryHandle,
    stems: Iterable<string>,
  ): Promise<void> {
    const handle = await folder.getFileHandle(recordFileName, { create: true });
    const writable = await handle.createWritable();
    await writable.write(asText(stems));
    await writable.close();
  }
}
