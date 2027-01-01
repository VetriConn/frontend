/**
 * applyCompanyStanding: what it sends.
 *
 * The step-up dialog requires a reason for a reinstatement as much as for a
 * suspension, and the API accepts one on both routes and records it on the
 * audit entry. The reinstate call had no field for it, so the reason an admin
 * typed was collected and dropped: the trail could say why a company was
 * suspended and never why it was let back in.
 */

import { applyCompanyStanding } from "@/components/pages/admin/companyStanding";
import { apiFetch } from "@/lib/api/client";

jest.mock("@/lib/api/client", () => ({
  ...jest.requireActual("@/lib/api/client"),
  apiFetch: jest.fn(),
}));

const mockedFetch = apiFetch as jest.MockedFunction<typeof apiFetch>;

/** The one request made, as its URL, method and parsed body. */
const sent = () => {
  expect(mockedFetch).toHaveBeenCalledTimes(1);
  const [url, init] = mockedFetch.mock.calls[0];
  return {
    url,
    method: init?.method,
    body: JSON.parse(String(init?.body)) as Record<string, unknown>,
  };
};

beforeEach(() => {
  mockedFetch.mockReset();
  mockedFetch.mockResolvedValue({ data: { _id: "c1", status: "approved" } });
});

describe("applyCompanyStanding", () => {
  it("suspends with the reason and the step-up credentials", async () => {
    await applyCompanyStanding("c1", "suspend", {
      password: "correct horse",
      totp_code: "123456",
      reason: "Posting scam listings",
    });

    const request = sent();
    expect(request.url).toMatch(/\/companies\/admin\/c1\/suspend$/);
    expect(request.method).toBe("PATCH");
    expect(request.body).toEqual({
      reason: "Posting scam listings",
      password: "correct horse",
      totp_code: "123456",
    });
  });

  it("reinstates with the reason too, not only the credentials", async () => {
    await applyCompanyStanding("c1", "reinstate", {
      password: "correct horse",
      reason: "Suspended by mistake",
    });

    const request = sent();
    expect(request.url).toMatch(/\/companies\/admin\/c1\/reinstate$/);
    expect(request.method).toBe("PATCH");
    expect(request.body).toEqual({
      reason: "Suspended by mistake",
      password: "correct horse",
    });
  });

  it("hands back the company the API answered with", async () => {
    await expect(
      applyCompanyStanding("c1", "reinstate", {
        password: "correct horse",
        reason: "Suspended by mistake",
      }),
    ).resolves.toEqual({ _id: "c1", status: "approved" });
  });
});
