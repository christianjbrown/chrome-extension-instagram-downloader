import { UserFacingError } from "./plainWords";

const SLOW_DOWN = "Instagram asked us to slow down";

// Instagram turned a request down because too many were made, as opposed to
// any other failure. Only this one is worth waiting out.
export class RefusedError extends UserFacingError {
  override readonly name = "RefusedError";

  constructor(sentence: string = SLOW_DOWN) {
    super(sentence);
  }
}

/** The HTTP status Instagram answers with when it wants fewer requests. */
export const TOO_MANY_REQUESTS = 429;
