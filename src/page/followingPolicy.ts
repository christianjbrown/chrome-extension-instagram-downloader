// Decides whether Instagram's answer to a following list is a page at all,
// and which failures are worth waiting out.
import { UserFacingError } from "../shared/plainWords";
import { isJsonObject, type JsonObject } from "../shared/json";
import { RefusedError, TOO_MANY_REQUESTS } from "../shared/refusal";
import { FAILED_STATUS } from "./instagramApi";
import type { ResponsePolicy } from "./ports";

const text = {
  notListed: "Instagram would not list who you follow",
  http: "HTTP",
} as const;

const hasMessage = (body: unknown): body is JsonObject & { message: string } =>
  isJsonObject(body) && typeof body.message === "string";

const said = (body: unknown): string | undefined =>
  hasMessage(body) ? body.message : undefined;

function failureReason(status: number, body: unknown): string {
  return said(body) ?? `${text.http} ${String(status)}`;
}

const isListed = (body: unknown): body is JsonObject =>
  isJsonObject(body) && body.status !== FAILED_STATUS;

export class FollowingPolicy implements ResponsePolicy {
  accept(status: number, body: unknown): JsonObject {
    if (status === TOO_MANY_REQUESTS) throw new RefusedError();
    return this.page(status, body);
  }

  private page(status: number, body: unknown): JsonObject {
    if (isListed(body)) return body;
    // What Instagram said stays as the cause: the console shows it, and a
    // refusal is still recognised by its wording.
    throw new UserFacingError(text.notListed, {
      cause: failureReason(status, body),
    });
  }
}
