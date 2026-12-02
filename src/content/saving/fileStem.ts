/**
 * A file's name without its extension. Instagram can serve the same picture
 * as a different kind of file another day, so the stem is what identifies it.
 */
export const fileStem = (name: string): string => name.replace(/\.[^.]*$/, "");
