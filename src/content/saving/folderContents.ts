import { fileStem } from "./fileStem";
import type { FolderContents } from "./ports";

const fileKind: FileSystemHandleKind = "file";

// Saved files never start with a dot, unlike the record and a Mac's own files.
const isHidden = (name: string): boolean => name.startsWith(".");

const isVisibleFile = (
  entry: FileSystemDirectoryHandle | FileSystemFileHandle,
): entry is FileSystemFileHandle =>
  entry.kind === fileKind && !isHidden(entry.name);

// An empty file is a download that never finished.
const stemIfSaved = async (file: FileSystemFileHandle): Promise<string[]> =>
  (await file.getFile()).size > 0 ? [fileStem(file.name)] : [];

async function entriesIn(
  folder: FileSystemDirectoryHandle,
): Promise<(FileSystemDirectoryHandle | FileSystemFileHandle)[]> {
  const entries = [];
  for await (const entry of folder.values()) entries.push(entry);
  return entries;
}

const isUnrecorded =
  (recorded: ReadonlySet<string>) =>
  ({ name }: FileSystemFileHandle): boolean =>
    !recorded.has(fileStem(name));

export class SavedFolderContents implements FolderContents {
  async unrecorded(
    folder: FileSystemDirectoryHandle,
    recorded: ReadonlySet<string>,
  ): Promise<string[]> {
    const files = (await entriesIn(folder))
      .filter(isVisibleFile)
      .filter(isUnrecorded(recorded));
    return (await Promise.all(files.map(stemIfSaved))).flat();
  }
}
