// The ways a run can end that are not an ordinary failure, and how to tell
// them apart.

import { UserFacingError } from "../shared/plainWords";
export class BlockedError extends UserFacingError {
  override readonly name = "BlockedError";
}

// The name the platform gives an error from an aborted signal.
const abortErrorName = "AbortError";
const stoppedMessage = "Stopped";

export const abortError = (): DOMException =>
  new DOMException(stoppedMessage, abortErrorName);

export const isAbortError = (error: unknown): boolean =>
  error instanceof DOMException && error.name === abortErrorName;

// What Chrome throws at a content script left running in an open tab after
// the extension is reloaded or updated. Only reloading the page fixes it.
const contextInvalidatedText = "Extension context invalidated";

export const isContextInvalidated = (error: unknown): boolean =>
  error instanceof Error && error.message.includes(contextInvalidatedText);
