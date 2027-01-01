/**
 * applyMemberStanding: what it sends, and what it refreshes.
 *
 * The screens are tested through their dialogs in memberStanding.test.tsx.
 * This file is the part a rendered screen cannot show: after a change, every
 * cached view of the member list has to be dropped, wherever the change was
 * made from. The detail page holds none of those views, so without a global
 * refresh an admin who suspended somebody there and went back to the list
 * saw them still active.
 */

import { mutate } from "swr";
import { applyMemberStanding } from "@/components/pages/admin/memberStanding";
import { adminReinstateMember, adminSuspendMember } from "@/lib/api/admin";

jest.mock("swr", () => ({
  __esModule: true,
  mutate: jest.fn(),
}));

jest.mock("@/lib/api/admin", () => ({
  adminSuspendMember: jest.fn(),
  adminReinstateMember: jest.fn(),
}));

const globalMutate = mutate as jest.MockedFunction<typeof mutate>;
const suspend = adminSuspendMember as jest.MockedFunction<
  typeof adminSuspendMember
>;
const reinstate = adminReinstateMember as jest.MockedFunction<
  typeof adminReinstateMember
>;

beforeEach(() => {
  globalMutate.mockReset();
  suspend.mockReset();
  reinstate.mockReset();
  suspend.mockResolvedValue();
  reinstate.mockResolvedValue();
});

describe("applyMemberStanding", () => {
  it("suspends with the reason and the step-up credentials, nothing else", async () => {
    await applyMemberStanding("user-1", "suspend", {
      password: "correct horse",
      totp_code: "123456",
      reason: "Posting scam listings",
    });

    expect(suspend).toHaveBeenCalledWith("user-1", "Posting scam listings", {
      password: "correct horse",
      totp_code: "123456",
    });
    expect(reinstate).not.toHaveBeenCalled();
  });

  it("reinstates with the reason and the step-up credentials", async () => {
    await applyMemberStanding("user-1", "reinstate", {
      password: "correct horse",
      reason: "Suspended by mistake",
    });

    expect(reinstate).toHaveBeenCalledWith("user-1", "Suspended by mistake", {
      password: "correct horse",
      totp_code: undefined,
    });
    expect(suspend).not.toHaveBeenCalled();
  });

  it("refreshes every page of the member list and the count cards", async () => {
    await applyMemberStanding("user-1", "suspend", {
      password: "correct horse",
      reason: "Posting scam listings",
    });

    expect(globalMutate).toHaveBeenCalledTimes(1);
    const [matches, data, options] = globalMutate.mock.calls[0] as unknown as [
      (key: unknown) => boolean,
      undefined,
      { revalidate: boolean },
    ];
    expect(matches("admin-member-counts")).toBe(true);
    expect(matches(["admin-members", 1])).toBe(true);
    expect(matches(["admin-members", 7])).toBe(true);
    // Not the member's own detail record, which the page refetches itself,
    // and not anybody else's cache.
    expect(matches(["admin-member-detail", "user-1"])).toBe(false);
    expect(matches("admin-job-counts")).toBe(false);
    expect(data).toBeUndefined();
    expect(options).toEqual({ revalidate: true });
  });

  it("refreshes nothing when the API refuses, because nothing changed", async () => {
    suspend.mockRejectedValue(new Error("Step-up authentication failed"));

    await expect(
      applyMemberStanding("user-1", "suspend", {
        password: "wrong",
        reason: "Posting scam listings",
      }),
    ).rejects.toThrow("Step-up authentication failed");
    expect(globalMutate).not.toHaveBeenCalled();
  });
});
