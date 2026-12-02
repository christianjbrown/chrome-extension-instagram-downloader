// What the File System Access API throws for a file that is not there.
const notFoundErrorName = "NotFoundError";

const isNotFound = (error: unknown): boolean =>
  error instanceof DOMException && error.name === notFoundErrorName;

function fallbackFor<T>(error: unknown, fallback: T): T {
  if (isNotFound(error)) return fallback;
  throw error;
}

/** Reads from a folder, giving the fallback when the file is not there. */
export async function unlessMissing<T>(
  read: () => Promise<T>,
  fallback: T,
): Promise<T> {
  try {
    return await read();
  } catch (error) {
    return fallbackFor(error, fallback);
  }
}
