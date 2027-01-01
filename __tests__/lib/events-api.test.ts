/**
 * Tests for the admin half of the events API client.
 *
 * One thing is worth asserting: an update names the version it was made
 * against. The API can only refuse a stale save if it is told which version
 * the admin was looking at, and for a while this client sent the changed
 * fields and nothing else, so the second of two overlapping saves always won.
 */

import { adminUpdateEvent } from "@/lib/api/events";
import { apiFetch } from "@/lib/api/client";

jest.mock("@/lib/api/client", () => ({
  __esModule: true,
  apiFetch: jest.fn(),
  API_BASE_URL: "https://api.test",
}));

const mockedFetch = apiFetch as jest.MockedFunction<typeof apiFetch>;

const envelope = (data: unknown) => ({ success: true, message: "ok", data });

const bodyOf = (): Record<string, unknown> =>
  JSON.parse(String(mockedFetch.mock.calls[0][1]?.body));

describe("adminUpdateEvent", () => {
  beforeEach(() => {
    mockedFetch.mockReset();
    mockedFetch.mockResolvedValue(envelope({ _id: "evt_1", __v: 4 }));
  });

  it("PATCHes the event with the changed fields and the expected version", async () => {
    await adminUpdateEvent("evt_1", { title: "New title" }, 3);

    expect(String(mockedFetch.mock.calls[0][0])).toBe(
      "https://api.test/api/v1/events/evt_1",
    );
    expect(mockedFetch.mock.calls[0][1]).toMatchObject({ method: "PATCH" });
    expect(bodyOf()).toEqual({ title: "New title", expected_version: 3 });
  });

  it("sends version 0, which is a real version and not an absent one", async () => {
    // A brand-new event has never been saved again, so its version is 0. A
    // truthiness check anywhere on the way would drop it and turn the first
    // edit of every event into an unguarded one.
    await adminUpdateEvent("evt_1", { status: "published" }, 0);
    expect(bodyOf()).toEqual({ status: "published", expected_version: 0 });
  });

  it("keeps a null in the patch, which is how a field is cleared", async () => {
    await adminUpdateEvent("evt_1", { venue_name: null }, 2);
    expect(bodyOf()).toEqual({ venue_name: null, expected_version: 2 });
  });

  it("hands back the saved record, new version included", async () => {
    await expect(
      adminUpdateEvent("evt_1", { title: "New title" }, 3),
    ).resolves.toEqual({ _id: "evt_1", __v: 4 });
  });
});
