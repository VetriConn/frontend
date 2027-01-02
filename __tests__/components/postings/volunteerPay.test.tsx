import { screen, waitFor } from "@testing-library/react";
import { renderWithIntl } from "@/test-utils/renderWithIntl";
import userEvent from "@testing-library/user-event";
import CreateJobPosting from "@/components/pages/dashboard/postings/CreateJobPosting";
import {
  StepEssentials,
  StepReview,
  StepSalaryLocation,
} from "@/components/pages/dashboard/postings/steps";
import {
  INITIAL_FORM_DATA,
  applyFieldChange,
  formCompensation,
  isSalaryMissing,
  isVolunteerForm,
  withVolunteerPayRule,
  type JobFormData,
} from "@/components/pages/dashboard/postings/jobForm";
import { useMyCompanies } from "@/hooks/useCompanies";
import { getMyPosting, updatePosting } from "@/lib/api";
import type { PostedJobDetail } from "@/types/api";

/**
 * A volunteer role states no salary.
 *
 * The builder let "Volunteer / Unpaid" sit beside a typed salary: the boxes
 * stayed live, no step objected, the Review step printed the range and never
 * mentioned the payment type, and the board then showed "$52,000 CAD to
 * $61,000 CAD" next to "Volunteer, unpaid" on one card. Quick post had the
 * opposite hole: no payment type at all, so an hourly rate was stored with no
 * basis and an unpaid role could not be posted from it.
 *
 * Both modes render one pay block now, and the form itself cannot hold the
 * contradiction. These lock that from the data layer up to what is submitted.
 */

class NoopResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
(global as unknown as { ResizeObserver: unknown }).ResizeObserver =
  NoopResizeObserver;

const push = jest.fn();
let query = new URLSearchParams();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => query,
}));

jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast: jest.fn() }),
}));

jest.mock("@/hooks/useUserProfile", () => ({
  useUserProfile: () => ({
    userProfile: { id: "u1", full_name: "Dana Whitfield" },
  }),
}));

jest.mock("@/hooks/useCompanies", () => ({ useMyCompanies: jest.fn() }));

jest.mock("@/lib/api", () => ({
  canPostJobsFor: () => true,
  createPosting: jest.fn(),
  getMyPosting: jest.fn(),
  updatePosting: jest.fn(),
}));

const mockGetMyPosting = getMyPosting as jest.MockedFunction<
  typeof getMyPosting
>;
const mockUpdatePosting = updatePosting as jest.MockedFunction<
  typeof updatePosting
>;

const mockCompanies = useMyCompanies as jest.MockedFunction<
  typeof useMyCompanies
>;
type CompaniesResult = ReturnType<typeof useMyCompanies>;

const NORTHLINE = {
  _id: "c1",
  name: "Northline Logistics",
  status: "approved",
} as unknown as CompaniesResult["companies"][number];

function companiesState(over: Partial<CompaniesResult> = {}): CompaniesResult {
  return {
    companies: [],
    pendingCompany: null,
    approvedCompanies: [],
    isLoading: false,
    isError: false,
    error: undefined,
    mutate: jest.fn(),
    ...over,
  } as CompaniesResult;
}

/** A posting complete enough to pass every step, paid an annual salary. */
const SALARIED_JOB: PostedJobDetail = {
  _id: "j1",
  id: "shuttle-driver-abc",
  role: "Shuttle Driver",
  company_name: "Dana Whitfield",
  job_category: "driving-logistics",
  city: "Ottawa",
  state_province: "ON",
  country: "Canada",
  description: "<p>Drive the scheduled shuttle route.</p>",
  responsibilities: ["Drive the scheduled route"],
  compensation: { min: 52000, max: 61000, currency: "CAD", basis: "salary" },
};

const form = (over: Partial<JobFormData> = {}): JobFormData => ({
  ...INITIAL_FORM_DATA,
  ...over,
});

const noop = () => {};

const minBox = () => screen.getByLabelText(/^(salary \(min\)|minimum)/i);
const maxBox = () => screen.getByLabelText(/^(salary \(max\)|maximum)/i);
const paymentType = () => screen.getByRole("combobox", { name: /^Payment Type/ });

async function choosePaymentType(
  user: ReturnType<typeof userEvent.setup>,
  label: string,
) {
  await user.click(paymentType());
  await user.click(screen.getByRole("option", { name: label }));
}

async function loadDraft(job: PostedJobDetail, companies = companiesState()) {
  query = new URLSearchParams("draftId=j1");
  mockGetMyPosting.mockResolvedValue(job);
  mockCompanies.mockReturnValue(companies);
  renderWithIntl(<CreateJobPosting />);
  await waitFor(() =>
    expect(screen.getByDisplayValue("Shuttle Driver")).toBeInTheDocument(),
  );
}

beforeEach(() => {
  push.mockClear();
  query = new URLSearchParams();
  window.scrollTo = jest.fn();
  mockGetMyPosting.mockReset();
  mockUpdatePosting.mockReset();
  mockUpdatePosting.mockResolvedValue({
    _id: "j1",
    id: "shuttle-driver-abc",
    role: "Shuttle Driver",
    company_name: "Dana Whitfield",
    moderation_status: "pending",
  });
});

describe("the pay rule in the form's data layer", () => {
  it("empties both salary boxes the moment volunteer is chosen", () => {
    const next = applyFieldChange(
      form({ salary_min: "52000", salary_max: "61000", payment_type: "salary" }),
      "payment_type",
      "volunteer",
    );
    expect(next.payment_type).toBe("volunteer");
    expect(next.salary_min).toBe("");
    expect(next.salary_max).toBe("");
  });

  it("leaves the salary alone for every other payment type", () => {
    for (const type of ["salary", "hourly", "commission", "stipend", ""]) {
      const next = applyFieldChange(
        form({ salary_min: "22", salary_max: "26" }),
        "payment_type",
        type,
      );
      expect(next.salary_min).toBe("22");
      expect(next.salary_max).toBe("26");
    }
  });

  it("cannot be handed a figure while the role is volunteer", () => {
    const next = applyFieldChange(
      form({ payment_type: "volunteer" }),
      "salary_min",
      "52000",
    );
    expect(next.salary_min).toBe("");
  });

  it("applies to a posting loaded for editing, not only to an edit", () => {
    const loaded = withVolunteerPayRule(
      form({ payment_type: "volunteer", salary_min: "52000", salary_max: "61000" }),
    );
    expect(loaded.salary_min).toBe("");
    expect(loaded.salary_max).toBe("");

    const paid = form({ payment_type: "hourly", salary_min: "22" });
    expect(withVolunteerPayRule(paid)).toBe(paid);
  });

  it("asks a paid role for a salary and a volunteer role for none", () => {
    expect(isSalaryMissing(form())).toBe(true);
    expect(isSalaryMissing(form({ payment_type: "hourly" }))).toBe(true);
    expect(isSalaryMissing(form({ salary_max: "61000" }))).toBe(false);
    expect(isSalaryMissing(form({ payment_type: "volunteer" }))).toBe(false);
    expect(isVolunteerForm(form({ payment_type: "volunteer" }))).toBe(true);
    expect(isVolunteerForm(form({ payment_type: "salary" }))).toBe(false);
  });

  it("describes the form's pay in the shape the board formats", () => {
    expect(
      formCompensation(
        form({ salary_min: "22", salary_max: "26", payment_type: "hourly" }),
      ),
    ).toEqual({ min: 22, max: 26, currency: "CAD", basis: "hourly" });
    // An empty or zero box is an unstated figure, as the server stores it.
    expect(formCompensation(form({ salary_min: "0", salary_max: "" }))).toEqual({
      currency: "CAD",
    });
    expect(formCompensation(form({ payment_type: "volunteer" }))).toEqual({
      currency: "CAD",
      basis: "volunteer",
    });
  });
});

describe("the pay block", () => {
  it("switches the salary boxes off for a volunteer role, and says why", () => {
    renderWithIntl(
      <StepSalaryLocation
        formData={form({ payment_type: "volunteer" })}
        errors={{}}
        onChange={noop}
        onToggle={noop}
      />,
    );

    expect(minBox()).toBeDisabled();
    expect(maxBox()).toBeDisabled();
    // The reason is on the page and tied to both boxes, so a dimmed field is
    // not left to explain itself.
    const reason = screen.getByText(/this role is unpaid/i);
    expect(minBox()).toHaveAttribute("aria-describedby", reason.id);
    expect(maxBox()).toHaveAttribute("aria-describedby", reason.id);
  });

  it("leaves them on for every paid type and for no type at all", () => {
    for (const type of ["", "salary", "hourly", "commission", "stipend"]) {
      const { unmount } = renderWithIntl(
        <StepSalaryLocation
          formData={form({ payment_type: type })}
          errors={{}}
          onChange={noop}
          onToggle={noop}
        />,
      );
      expect(minBox()).toBeEnabled();
      expect(maxBox()).toBeEnabled();
      expect(screen.queryByText(/this role is unpaid/i)).not.toBeInTheDocument();
      unmount();
    }
  });

  it("gives quick post the same payment type control as the full builder", async () => {
    const user = userEvent.setup();
    renderWithIntl(<StepEssentials formData={form()} errors={{}} onChange={noop} />);

    // Quick post had salary and currency and no way to say what the figure
    // was a rate of.
    await user.click(paymentType());
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Annual Salary",
      "Hourly Rate",
      "Commission-based",
      "Stipend",
      "Volunteer / Unpaid",
    ]);
  });

  it("does not mark the salary required on a volunteer quick post", () => {
    // RequiredMark adds a screen-reader "(required)" to the label it marks.
    const minLabel = () => screen.getByText(/^salary \(min\)/i);

    const { unmount } = renderWithIntl(
      <StepEssentials formData={form()} errors={{}} onChange={noop} />,
    );
    expect(minBox()).toBeEnabled();
    expect(minLabel()).toHaveTextContent("(required)");
    unmount();

    renderWithIntl(
      <StepEssentials
        formData={form({ payment_type: "volunteer" })}
        errors={{}}
        onChange={noop}
      />,
    );
    expect(minBox()).toBeDisabled();
    expect(maxBox()).toBeDisabled();
    expect(minLabel()).not.toHaveTextContent("(required)");
  });
});

describe("the review step", () => {
  it("says an unpaid role is unpaid before it is published", () => {
    renderWithIntl(
      <StepReview
        formData={form({
          job_title: "Community Greeter",
          job_category: "retail",
          city: "Ottawa",
          description: "<p>Welcome visitors.</p>",
          responsibilities: "Greet visitors",
          payment_type: "volunteer",
        })}
      />,
    );

    // In the preview card and in the checklist, with the payment type named.
    expect(screen.getAllByText("Volunteer, unpaid").length).toBe(2);
    expect(screen.getByText("Volunteer / Unpaid")).toBeInTheDocument();
    // An unpaid role owes no salary, so nothing is reported missing.
    expect(
      screen.queryByText(/please complete the required fields/i),
    ).not.toBeInTheDocument();
  });

  it("states the payment type of a paid role, and prints the pay as the board will", () => {
    renderWithIntl(
      <StepReview
        formData={form({
          job_title: "Shuttle Driver",
          salary_min: "22",
          salary_max: "26",
          payment_type: "hourly",
        })}
      />,
    );

    expect(screen.getAllByText("$22 CAD to $26 CAD hourly").length).toBe(2);
    expect(screen.getByText("Hourly Rate")).toBeInTheDocument();
  });

  it("still reports a paid role with no salary as incomplete", () => {
    renderWithIntl(
      <StepReview
        formData={form({
          job_title: "Shuttle Driver",
          job_category: "driving-logistics",
          city: "Ottawa",
          description: "<p>Drive.</p>",
          responsibilities: "Drive",
        })}
      />,
    );
    expect(
      screen.getByText(/please complete the required fields/i),
    ).toBeInTheDocument();
  });
});

describe("posting a volunteer role", () => {
  it("clears and switches off the salary in quick post, and publishes without one", async () => {
    const user = userEvent.setup();
    await loadDraft(SALARIED_JOB);

    expect(minBox()).toHaveValue(52000);
    expect(maxBox()).toHaveValue(61000);

    await choosePaymentType(user, "Volunteer / Unpaid");

    expect(minBox()).toHaveValue(null);
    expect(maxBox()).toHaveValue(null);
    expect(minBox()).toBeDisabled();
    expect(maxBox()).toBeDisabled();

    // "Add a salary or range" used to block this step for every posting.
    await user.click(screen.getByRole("button", { name: /continue/i }));
    await waitFor(() =>
      expect(screen.getByText("Review Your Posting")).toBeInTheDocument(),
    );
    expect(screen.getAllByText("Volunteer, unpaid").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: /publish job/i }));
    await waitFor(() => expect(mockUpdatePosting).toHaveBeenCalled());
    const [, payload] = mockUpdatePosting.mock.calls[0];
    expect(payload.payment_type).toBe("volunteer");
    // Sent as the empty string, which is how the server is told to remove a
    // stored figure. An absent key would leave the old salary in place.
    expect(payload.salary_min).toBe("");
    expect(payload.salary_max).toBe("");
    expect(payload.status).toBe("published");
  });

  it("switches the boxes back on for any other choice, and asks for a salary again", async () => {
    const user = userEvent.setup();
    await loadDraft(SALARIED_JOB);

    await choosePaymentType(user, "Volunteer / Unpaid");
    expect(minBox()).toBeDisabled();

    await choosePaymentType(user, "Hourly Rate");
    expect(minBox()).toBeEnabled();
    expect(maxBox()).toBeEnabled();
    // The annual figure does not come back as an hourly one.
    expect(minBox()).toHaveValue(null);

    await user.click(screen.getByRole("button", { name: /continue/i }));
    expect(
      await screen.findByText(
        "Add a salary or range, or set the payment type to Volunteer / Unpaid",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("Review Your Posting")).not.toBeInTheDocument();
  });

  it("drops the salary error when volunteer is chosen in answer to it", async () => {
    const user = userEvent.setup();
    await loadDraft({ ...SALARIED_JOB, compensation: undefined });

    await user.click(screen.getByRole("button", { name: /continue/i }));
    expect(await screen.findByText(/add a salary or range/i)).toBeInTheDocument();

    await choosePaymentType(user, "Volunteer / Unpaid");
    expect(screen.queryByText(/add a salary or range/i)).not.toBeInTheDocument();
  });

  it("asks for the payment type of a salary, and moves on once it has one", async () => {
    const user = userEvent.setup();
    await loadDraft({
      ...SALARIED_JOB,
      compensation: { min: 22, max: 26, currency: "CAD" },
    });

    await user.click(screen.getByRole("button", { name: /continue/i }));
    expect(await screen.findByText("Choose a payment type")).toBeInTheDocument();
    expect(paymentType()).toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByText("Review Your Posting")).not.toBeInTheDocument();

    await choosePaymentType(user, "Hourly Rate");
    expect(screen.queryByText("Choose a payment type")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /continue/i }));
    expect(await screen.findByText("Review Your Posting")).toBeInTheDocument();
  });

  it("does not resubmit a salary that a volunteer posting was stored with", async () => {
    const user = userEvent.setup();
    await loadDraft({
      ...SALARIED_JOB,
      compensation: { min: 52000, max: 61000, currency: "CAD", basis: "volunteer" },
    });

    // Loaded as an unpaid role: nothing sits behind the switched-off boxes.
    expect(minBox()).toBeDisabled();
    expect(minBox()).toHaveValue(null);
    expect(maxBox()).toHaveValue(null);

    await user.click(screen.getByRole("button", { name: /save as draft/i }));
    await waitFor(() => expect(mockUpdatePosting).toHaveBeenCalled());
    const [, payload] = mockUpdatePosting.mock.calls[0];
    expect(payload.payment_type).toBe("volunteer");
    expect(payload.salary_min).toBe("");
    expect(payload.salary_max).toBe("");
  });

  it("holds through the full builder's own steps to its review", async () => {
    const user = userEvent.setup();
    await loadDraft(
      SALARIED_JOB,
      companiesState({ companies: [NORTHLINE], approvedCompanies: [NORTHLINE] }),
    );
    const next = () => user.click(screen.getByRole("button", { name: /continue/i }));

    // Job Details, Description, Requirements, then Salary & Location.
    await next();
    await next();
    await next();
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "Salary & Location" }),
      ).toBeInTheDocument(),
    );
    expect(minBox()).toHaveValue(52000);

    await choosePaymentType(user, "Volunteer / Unpaid");
    expect(minBox()).toBeDisabled();
    expect(minBox()).toHaveValue(null);
    expect(maxBox()).toBeDisabled();

    // No salary is demanded of it, and the review names the payment type:
    // step 6 used to print the range and never mention volunteer at all.
    await next();
    await next();
    await waitFor(() =>
      expect(screen.getByText("Review Your Posting")).toBeInTheDocument(),
    );
    expect(screen.getAllByText("Volunteer, unpaid").length).toBe(2);
    expect(screen.getByText("Volunteer / Unpaid")).toBeInTheDocument();
    expect(screen.queryByText(/52,000/)).not.toBeInTheDocument();
  });
});
