/**
 * The company editor sends only the fields that changed.
 *
 * It used to send every field. The server refuses an empty email or website,
 * so a company that had neither could not save anything, not even its city
 * (found in a local browser test). An emptied field is sent as "", which the
 * server stores as removed.
 */
import React from "react";
import {
  renderWithIntl,
  screen,
  fireEvent,
  waitFor,
} from "@/test-utils/renderWithIntl";
import CompanyProfileEditor from "@/components/pages/companies/CompanyProfileEditor";
import type { Company } from "@/lib/api";

const updateCompany = jest.fn((id: string, input: Record<string, unknown>) => {
  void id;
  void input;
  return Promise.resolve({});
});

jest.mock("@/lib/api", () => ({
  updateCompany: (id: string, input: Record<string, unknown>) =>
    updateCompany(id, input),
  uploadCompanyLogo: jest.fn(),
  uploadCompanyBanner: jest.fn(),
}));

jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast: jest.fn() }),
}));

const company = (over: Partial<Company> = {}): Company =>
  ({
    _id: "c1",
    name: "Northline Logistics",
    industry: "",
    city: "Halifax",
    state_province: "",
    country: "Canada",
    phone_number: "",
    email: "",
    website: "",
    size: "",
    about_company: "",
    tagline: "",
    rc_number: "",
    registration_authority: "",
    ...over,
  }) as Company;

const renderEditor = (c: Company) =>
  renderWithIntl(
    <CompanyProfileEditor company={c} myRole="owner" onChanged={jest.fn()} />,
  );

describe("CompanyProfileEditor saves only what changed", () => {
  beforeEach(() => updateCompany.mockClear());

  it("cannot save before anything changes", () => {
    renderEditor(company());
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
  });

  it("sends only the edited field for a company with no email or website", async () => {
    renderEditor(company());
    fireEvent.change(screen.getByLabelText(/City/), { target: { value: "Moncton" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(updateCompany).toHaveBeenCalledTimes(1));
    expect(updateCompany).toHaveBeenCalledWith("c1", { city: "Moncton" });
  });

  it("sends an emptied website as an empty string", async () => {
    renderEditor(company({ website: "https://northline.ca" }));
    fireEvent.change(screen.getByLabelText(/Website/), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(updateCompany).toHaveBeenCalledTimes(1));
    expect(updateCompany).toHaveBeenCalledWith("c1", { website: "" });
  });
});
