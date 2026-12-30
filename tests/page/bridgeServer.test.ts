import { BridgeServer } from "../../src/page/bridgeServer";
import { UserFacingError } from "../../src/shared/plainWords";
import type { ProcedureTable } from "../../src/page/ports";

const pageWindow = {} as unknown as MessageEventSource;

function event(
  data: unknown,
  origin = "https://www.instagram.com",
  withPort = true,
  source: unknown = pageWindow,
) {
  const port = { postMessage: vi.fn() };
  return {
    port,
    event: {
      data,
      origin,
      source,
      ports: withPort ? [port] : [],
    } as unknown as MessageEvent,
  };
}

const isObject = (input: unknown): boolean =>
  typeof input === "object" && input !== null && !Array.isArray(input);

const procedure = (
  handle: () => Promise<unknown>,
  isInput: (input: unknown) => boolean = isObject,
) => ({ isInput, handle });

// No "reel", so a known name the page does not answer is turned away too.
const procedures = {
  viewer: procedure(() => Promise.resolve({ id: "1", username: "me" })),
  media: procedure(
    () => Promise.reject(new Error("broken")),
    (input) =>
      isObject(input) && (input as { mediaId?: unknown }).mediaId === "1",
  ),
  account: procedure(() => Promise.reject(new Error("x"))),
  // Instagram's code can reject with things that are not Errors.
  // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors
  postsPage: procedure(() => Promise.reject("plain string")),
} as unknown as ProcedureTable;

describe("BridgeServer", () => {
  const log = { error: vi.fn() };
  const server = new BridgeServer(
    procedures,
    { origin: "https://www.instagram.com", source: pageWindow },
    { isRefusal: (error) => error instanceof Error && error.message === "x" },
    log,
  );

  it("answers a request on its port", async () => {
    const { port, event: e } = event({ igdlProcedure: "viewer", input: {} });
    await server.handle(e);
    expect(port.postMessage).toHaveBeenCalledWith({
      ok: true,
      value: { id: "1", username: "me" },
    });
  });

  it("reports failures as messages", async () => {
    const failed = event({ igdlProcedure: "media", input: { mediaId: "1" } });
    await server.handle(failed.event);
    expect(failed.port.postMessage).toHaveBeenCalledWith({
      ok: false,
      sentence: undefined,
    });
    expect(log.error).toHaveBeenCalledWith(
      expect.any(String),
      new Error("broken"),
    );
    const thrown = event({
      igdlProcedure: "postsPage",
      input: { username: "a" },
    });
    await server.handle(thrown.event);
    expect(thrown.port.postMessage).toHaveBeenCalledWith({
      ok: false,
      sentence: undefined,
    });
    const unknown = event({ igdlProcedure: "nothing", input: {} });
    await server.handle(unknown.event);
    expect(unknown.port.postMessage).toHaveBeenCalledWith({
      ok: false,
    });
  });

  it("rejects inherited names and inputs of the wrong shape", async () => {
    for (const name of ["constructor", "toString", "__proto__", "reel"]) {
      const { port, event: e } = event({ igdlProcedure: name, input: {} });
      await server.handle(e);
      expect(port.postMessage).toHaveBeenCalledWith({
        ok: false,
      });
    }
    for (const input of [null, [], { mediaId: "../x" }, "x"]) {
      const { port, event: e } = event({ igdlProcedure: "media", input });
      await server.handle(e);
      expect(port.postMessage).toHaveBeenCalledWith({
        ok: false,
      });
    }
  });

  it("ignores other origins, port-less messages and unrelated data", async () => {
    for (const { port, event: e } of [
      event({ igdlProcedure: "viewer" }, "https://evil.example"),
      event({ igdlProcedure: "viewer" }, undefined, false),
      event({ igdlProcedure: "viewer", input: {} }, undefined, true, {}),
      event({ hello: true }),
    ]) {
      await server.handle(e);
      expect(port.postMessage).not.toHaveBeenCalled();
    }
  });

  it("listens for window messages", async () => {
    const target = { addEventListener: vi.fn() };
    server.listen(target);
    const listener = target.addEventListener.mock.calls[0]?.[1] as (
      e: MessageEvent,
    ) => void;
    const { port, event: e } = event({ igdlProcedure: "viewer", input: {} });
    listener(e);
    await vi.waitFor(() => {
      expect(port.postMessage).toHaveBeenCalled();
    });
  });

  it("sends the sentence an error was given for the person", async () => {
    const worded = new BridgeServer(
      {
        viewer: procedure(() =>
          Promise.reject(new UserFacingError("Post not found")),
        ),
      } as unknown as ProcedureTable,
      { origin: "https://www.instagram.com", source: pageWindow },
      { isRefusal: () => false },
      log,
    );
    const { port, event: e } = event({ igdlProcedure: "viewer", input: {} });
    await worded.handle(e);
    expect(port.postMessage).toHaveBeenCalledWith({
      ok: false,
      sentence: "Post not found",
    });
  });

  it("flags a rate limit so the content script knows to wait", async () => {
    const refused = event({
      igdlProcedure: "account",
      input: { username: "a" },
    });
    await server.handle(refused.event);
    expect(refused.port.postMessage).toHaveBeenCalledWith({
      ok: false,
      sentence: undefined,
      refused: true,
    });
  });
});
