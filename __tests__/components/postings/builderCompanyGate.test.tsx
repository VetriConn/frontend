import { screen, waitFor } from "@testing-library/react";
import { renderWithIntl } from "@/test-utils/renderWithIntl";
import userEvent from "@testing-library/user-event";
import CreateJobPosting from "@/components/pages/dashboard/postings/CreateJobPosting";
import { useMyCompanies } from "@/hooks/useCompanies";

/**
 * The full builder is a company surface.
 *
 * Its extra steps describe an employer with a hiring process — screening
 * questions, hiring stages, an FAQ — and the postings they produce belong to a
 * company workspace teammates can work the applicants from. An individual
 * quick-posting one role has nowhere to put any of that, so the builder is
 * gated on holding an approved Company Page rather than offered and then only
 * half applicable.
 *
 * The gate is derived rather than stored, and these lock the three things
 * that makes subtle:
 *
 *  - the company list arrives over the network, so before it lands EVERY
 *    account looks companyless. Deciding then would show the six-step builder
 *    and snap it to two a moment later, or tell a company owner to create the
 *    company they already have;
 *  - editing is gated the same way, and an account with no company editing a
 *    rich posting must not silently lose the fields it can no longer see;
 *  - "create a company" is the wrong advice for someone already waiting on
 *    review.
 */

// jsdom has no ResizeObserver, and the wizard observes the navbar to measure
// its sticky offsets. A no-op is enough: nothing here asserts on layout.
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

// eslint-disable-next-line @typescript-eslint/no-require-imports
const api = require("@/lib/api");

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

/** SelectField renders a CustomDropdown, so "Post as" is a combobox. */
const postAs = () => screen.getByRole("combobox", { name: "Post as" });

beforeEach(() => {
  push.mockClear();
  query = new URLSearchParams();
  api.updatePosting.mockReset();
  api.updatePosting.mockResolvedValue({ _id: "j1", moderation_status: "pending" });
});

/** A posting with everything the full builder can express. */
const RICH_JOB = {
  _id: "j1",
  id: "warehouse-supervisor-abc",
  role: "Warehouse Supervisor",
  company_name: "Dana Whitfield",
  description: "Run our Burnaby floor.",
  hiring_stages: ["Phone screen", "Floor walkthrough"],
  faqs: [{ question: "Shift premium?", answer: "Yes." }],
  screening_questions: [
    {
      id: "q-cert",
      question: "Do you hold a valid forklift certification?",
      type: "yes_no" as const,
      preferred_answers: ["yes"],
      weight: 5,
    },
  ],
};

describe("job builder company gate", () => {
  it("waits for the company answer instead of guessing at it", () => {
    mockCompanies.mockReturnValue(companiesState({ isLoading: true }));
    renderWithIntl(<CreateJobPosting />);

    // Neither mode is committed to while the list is in flight — showing the
    // six-step builder here is what produces the snap-to-two a moment later.
    expect(screen.getByText(/checking your company profile/i)).toBeInTheDocument();
    expect(screen.queryByText("Screening & Hiring")).not.toBeInTheDocument();
    expect(screen.queryByText("Essentials")).not.toBeInTheDocument();
  });

  it("puts an account with no company into quick post, and says why", () => {
    mockCompanies.mockReturnValue(companiesState());
    renderWithIntl(<CreateJobPosting />);

    expect(screen.getByText("Essentials")).toBeInTheDocument();
    expect(screen.queryByText("Screening & Hiring")).not.toBeInTheDocument();

    expect(screen.getByText(/no company on your account yet/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /create a company/i })).toHaveAttribute(
      "href",
      "/dashboard/companies/apply",
    );
    // The door is visible but shut, rather than missing.
    expect(screen.getByRole("button", { name: "Full builder" })).toBeDisabled();
  });

  it("refuses the switch even when it is asked for from elsewhere", async () => {
    const user = userEvent.setup();
    mockCompanies.mockReturnValue(companiesState());
    renderWithIntl(<CreateJobPosting />);

    // The toggle is hidden below the sm breakpoint, so the guard has to live
    // in switchMode rather than only on the button.
    await user.click(screen.getByRole("button", { name: "Full builder" }));
    expect(screen.queryByText("Screening & Hiring")).not.toBeInTheDocument();
  });

  it("tells someone awaiting review to wait, not to apply again", () => {
    mockCompanies.mockReturnValue(
      companiesState({
        companies: [NORTHLINE],
        pendingCompany: NORTHLINE as unknown as CompaniesResult["pendingCompany"],
      }),
    );
    renderWithIntl(<CreateJobPosting />);

    expect(screen.getByText(/northline logistics is under review/i)).toBeInTheDocument();
    expect(screen.queryByText(/no company on your account yet/i)).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /create a company/i }),
    ).not.toBeInTheDocument();
  });

  it("opens the full builder for a company, posting as that company", () => {
    mockCompanies.mockReturnValue(
      companiesState({ companies: [NORTHLINE], approvedCompanies: [NORTHLINE] }),
    );
    renderWithIntl(<CreateJobPosting />);

    expect(screen.getByText("Screening & Hiring")).toBeInTheDocument();

    // Resolved to the company without being picked: an unset selection here
    // is not "post as an individual", because that option isn't offered.
    expect(postAs()).toHaveTextContent("Northline Logistics");
  });

  it("offers no individual option inside the full builder", async () => {
    const user = userEvent.setup();
    mockCompanies.mockReturnValue(
      companiesState({ companies: [NORTHLINE], approvedCompanies: [NORTHLINE] }),
    );
    renderWithIntl(<CreateJobPosting />);

    await user.click(postAs());

    const options = screen.getAllByRole("option").map((o) => o.textContent);
    expect(options).toEqual(["Northline Logistics"]);
  });

  it("edits through the essentials when the account has no company", async () => {
    query = new URLSearchParams("draftId=j1");
    api.getMyPosting.mockResolvedValue(RICH_JOB);
    mockCompanies.mockReturnValue(companiesState());
    renderWithIntl(<CreateJobPosting />);

    await waitFor(() =>
      expect(screen.getByDisplayValue("Warehouse Supervisor")).toBeInTheDocument(),
    );

    expect(screen.getByText("Essentials")).toBeInTheDocument();
    expect(screen.queryByText("Screening & Hiring")).not.toBeInTheDocument();
    // "Post as" is gone: ownership is fixed once a posting exists, and
    // updateJobSchema doesn't accept company_id, so offering the choice was
    // offering something the server discards.
    expect(
      screen.queryByRole("combobox", { name: "Post as" }),
    ).not.toBeInTheDocument();
    // The advice changes with the situation — there is no individual posting
    // left to make here.
    expect(
      screen.getByText(/anything this posting already has beyond them stays/i),
    ).toBeInTheDocument();
  });

  it("sends the hidden fields back untouched when it saves", async () => {
    const user = userEvent.setup();
    query = new URLSearchParams("draftId=j1");
    api.getMyPosting.mockResolvedValue(RICH_JOB);
    mockCompanies.mockReturnValue(companiesState());
    renderWithIntl(<CreateJobPosting />);

    await waitFor(() =>
      expect(screen.getByDisplayValue("Warehouse Supervisor")).toBeInTheDocument(),
    );
    await user.click(screen.getByRole("button", { name: /save as draft/i }));

    // The whole point of gating edits: the form is a superset, so the steps
    // this mode doesn't render still submit exactly what was loaded. Losing
    // an employer's screening questions because they lost a company would be
    // the gate quietly deleting their work.
    await waitFor(() => expect(api.updatePosting).toHaveBeenCalled());
    const [, payload] = api.updatePosting.mock.calls[0];
    expect(payload.screening_questions).toEqual(RICH_JOB.screening_questions);
    expect(payload.hiring_stages).toEqual(RICH_JOB.hiring_stages);
    expect(payload.faqs).toEqual(RICH_JOB.faqs);
  });

  /**
   * Who the posting belongs to.
   *
   * Quick post used to open on "Dana Whitfield (individual)" for an owner
   * whose full builder, one tab away, opened on the company. The posting and
   * every applicant to it then belonged to her personally: teammates could
   * not manage it, and suspending the company left it on the board. Nothing
   * on screen said so, because the note that explains ownership only showed
   * once a company was selected.
   */
  describe("who the posting belongs to", () => {
    const COMPANY_NOTE =
      "This posting and its applicants belong to the company, and your teammates can manage them.";
    const PERSONAL_NOTE = "This posting belongs to you personally.";

    const withCompany = () =>
      mockCompanies.mockReturnValue(
        companiesState({ companies: [NORTHLINE], approvedCompanies: [NORTHLINE] }),
      );

    const openQuickPost = async (user: ReturnType<typeof userEvent.setup>) => {
      await user.click(screen.getByRole("button", { name: "Quick post" }));
      await waitFor(() =>
        expect(screen.getByText("Essentials")).toBeInTheDocument(),
      );
    };

    const pickPostAs = async (
      user: ReturnType<typeof userEvent.setup>,
      name: string,
    ) => {
      await user.click(postAs());
      await user.click(screen.getByRole("option", { name }));
    };

    beforeEach(() => {
      api.createPosting.mockReset();
      api.createPosting.mockResolvedValue({ _id: "j9" });
    });

    it("opens quick post on the company, with the same ownership note", async () => {
      const user = userEvent.setup();
      withCompany();
      renderWithIntl(<CreateJobPosting />);

      // The full builder, as it always was.
      expect(postAs()).toHaveTextContent("Northline Logistics");
      expect(screen.getByText(COMPANY_NOTE)).toBeInTheDocument();

      await openQuickPost(user);

      // The same owner and the same sentence, one tab apart.
      expect(postAs()).toHaveTextContent("Northline Logistics");
      expect(screen.getByText(COMPANY_NOTE)).toBeInTheDocument();
      expect(screen.queryByText(PERSONAL_NOTE)).not.toBeInTheDocument();
    });

    it("defaults to the company when quick post is the way in", () => {
      withCompany();
      renderWithIntl(<CreateJobPosting variant="lite" />);

      expect(screen.getByText("Essentials")).toBeInTheDocument();
      expect(postAs()).toHaveTextContent("Northline Logistics");
      expect(screen.getByText(COMPANY_NOTE)).toBeInTheDocument();
    });

    it("still lets quick post be a personal posting, and says so", async () => {
      const user = userEvent.setup();
      withCompany();
      renderWithIntl(<CreateJobPosting />);
      await openQuickPost(user);

      await user.click(postAs());
      expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
        "Dana Whitfield (individual)",
        "Northline Logistics",
      ]);
      await user.click(
        screen.getByRole("option", { name: "Dana Whitfield (individual)" }),
      );

      expect(postAs()).toHaveTextContent("Dana Whitfield (individual)");
      expect(screen.getByText(PERSONAL_NOTE)).toBeInTheDocument();
      expect(screen.queryByText(COMPANY_NOTE)).not.toBeInTheDocument();
    });

    it("files a quick post under the company unless told otherwise", async () => {
      const user = userEvent.setup();
      withCompany();
      renderWithIntl(<CreateJobPosting />);
      await openQuickPost(user);

      await user.type(screen.getByLabelText(/job title/i), "Shuttle Driver");
      await user.click(screen.getByRole("button", { name: /save as draft/i }));

      // The stored document is what the finding measured: posted_as
      // "individual" with no company_id, from the mode an employer in a
      // hurry picks.
      await waitFor(() => expect(api.createPosting).toHaveBeenCalled());
      expect(api.createPosting.mock.calls[0][0].company_id).toBe("c1");
    });

    it("files it under the person only when they chose that", async () => {
      const user = userEvent.setup();
      withCompany();
      renderWithIntl(<CreateJobPosting />);
      await openQuickPost(user);

      await pickPostAs(user, "Dana Whitfield (individual)");
      await user.type(screen.getByLabelText(/job title/i), "Shuttle Driver");
      await user.click(screen.getByRole("button", { name: /save as draft/i }));

      await waitFor(() => expect(api.createPosting).toHaveBeenCalled());
      expect(api.createPosting.mock.calls[0][0].company_id).toBeUndefined();
    });

    it("does not carry a personal pick through the full builder", async () => {
      const user = userEvent.setup();
      withCompany();
      renderWithIntl(<CreateJobPosting />);
      await openQuickPost(user);
      await pickPostAs(user, "Dana Whitfield (individual)");

      // The full builder has no individual option, so it shows the company.
      await user.click(screen.getByRole("button", { name: "Full builder" }));
      await waitFor(() =>
        expect(screen.getByText("Screening & Hiring")).toBeInTheDocument(),
      );
      expect(postAs()).toHaveTextContent("Northline Logistics");

      // And the owner on screen is the owner on the way back. Posting
      // personally is chosen again here, never inherited from a screen that
      // stopped showing it.
      await openQuickPost(user);
      expect(postAs()).toHaveTextContent("Northline Logistics");
      expect(screen.getByText(COMPANY_NOTE)).toBeInTheDocument();
    });
  });
});
