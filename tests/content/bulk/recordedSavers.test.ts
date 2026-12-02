import {
  RecordedSavers,
  RecordingSaver,
  UnrecordedOnlySaver,
} from "../../../src/content/bulk/recordedSavers";
import type { ItemSaver } from "../../../src/content/bulk/ports";
import { asFolder, MemoryFolder, signal } from "../helpers";
import type { WriteOutcome } from "../../../src/content/saving/ports";

const folder = asFolder(new MemoryFolder());
const item = { id: "1", username: "a", takenAt: 5, url: "https://x.com/1.jpg" };

function parts(recorded: boolean, outcome: WriteOutcome = "saved") {
  const record = {
    has: vi.fn(() => recorded),
    add: vi.fn(() => Promise.resolve()),
  };
  const inner = { save: vi.fn(() => Promise.resolve(outcome)) };
  return { record, inner };
}

describe("RecordingSaver", () => {
  it.each([
    ["saved", 1],
    ["skipped", 1],
    ["failed", 0],
  ] as const)("records a %s file %i times", async (outcome, times) => {
    const { record, inner } = parts(false, outcome);
    const saver = new RecordingSaver(inner, record);
    await expect(saver.save(folder, item, signal())).resolves.toBe(outcome);
    expect(record.add).toHaveBeenCalledTimes(times);
  });
});

describe("UnrecordedOnlySaver", () => {
  it("skips a recorded file without looking for it", async () => {
    const { record, inner } = parts(true);
    const saver = new UnrecordedOnlySaver(inner, record);
    await expect(saver.save(folder, item, signal())).resolves.toBe("skipped");
    expect(inner.save).not.toHaveBeenCalled();
  });

  it("saves a file that is not recorded", async () => {
    const { record, inner } = parts(false);
    const saver = new UnrecordedOnlySaver(inner, record);
    await expect(saver.save(folder, item, signal())).resolves.toBe("saved");
  });

  it("stops among recorded files when the run is stopped", async () => {
    const { record, inner } = parts(true);
    const saver = new UnrecordedOnlySaver(inner, record);
    await expect(
      saver.save(folder, item, AbortSignal.abort()),
    ).rejects.toMatchObject({ name: "AbortError" });
  });
});

describe("RecordedSavers", () => {
  it("opens the folder's record and layers it over the shared saver", async () => {
    const { record, inner } = parts(false);
    const open = vi.fn(() => Promise.resolve(record));
    const layered: ItemSaver = parts(false).inner;
    const layers = vi.fn(() => layered);
    const savers = new RecordedSavers({ open }, inner, layers);
    await expect(savers.start(folder)).resolves.toBe(layered);
    expect(open).toHaveBeenCalledWith(folder);
    expect(layers).toHaveBeenCalledWith(inner, record);
  });
});
