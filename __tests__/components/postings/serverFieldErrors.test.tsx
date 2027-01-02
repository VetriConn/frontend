import { screen, waitFor } from "@testing-library/react";
import { renderWithIntl } from "@/test-utils/renderWithIntl";
import userEvent from "@testing-library/user-event";
import CreateJobPosting from "@/components/pages/dashboard/postings/CreateJobPosting";
import {
  FIELD_STEP,
  INITIAL_FORM_DATA,
  serverFieldProblems,
  stepProblems as problemsFor,
  type BuilderMode,
  type JobFormData,
  type MarkedField,
} from "@/components/pages/dashboard/postings/jobForm";
import {
  StepDescription,
  StepEssentials,
  StepJobDetails,
  StepSalaryLocation,
} from "@/components/pages/dashboard/postings/steps";
import { ApiError } from "@/lib/api/client";
import { createTranslator } from "next-intl";
import en from "@/messages/en";
import { useMyCompanies } from "@/hooks/useCompanies";
import { getMyPosting, updatePosting } from "@/lib/api";
import type { PostedJobDetail } from "@/types/api";

/**
 * A save the server refuses says why, and shows where.
 *
 * The API answers a bad posting with "Validation failed" and one reason per
 * field. The client kept only the first half, so the builder's toast read
 * "Publish failed: Validation failed" whatever was wrong, and the sentence
 * that named the field ("A volunteer role cannot state a salary") never
 * reached the employer. Publish is also pressed on the last step, where no
 * field is drawn, so even a marked field would have been out of sight.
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

const showToast = jest.fn();
jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast }),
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

/** A posting complete enough to pass every step. */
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

const problemText = createTranslator({
  locale: "en",
  messages: en,
  namespace: "App.postings.problems",
});

/** stepProblems in the shipped English words. */
const stepProblems = (mode: BuilderMode, step: number, data: JobFormData) =>
  problemsFor(mode, step, data, problemText);

const VOLUNTEER_SALARY = "A volunteer role cannot state a salary";

const refusal = (...fields: [string, string][]) =>
  new ApiError(
    400,
    "Validation failed",
    fields.map(([field, message]) => ({ field, message })),
  );

const form = (over: Partial<JobFormData> = {}): JobFormData => ({
  ...INITIAL_FORM_DATA,
  ...over,
});

async function loadDraft(companies = companiesState()) {
  query = new URLSearchParams("draftId=j1");
  mockGetMyPosting.mockResolvedValue(SALARIED_JOB);
  mockCompanies.mockReturnValue(companies);
  renderWithIntl(<CreateJobPosting />);
  await waitFor(() =>
    expect(screen.getByDisplayValue("Shuttle Driver")).toBeInTheDocument(),
  );
}

/** Walks the six-step builder from its first step to Review. */
async function continueToReview(user: ReturnType<typeof userEvent.setup>) {
  for (let step = 1; step < 6; step += 1) {
    await user.click(screen.getByRole("button", { name: /continue/i }));
  }
  await waitFor(() =>
    expect(screen.getByText("Review Your Posting")).toBeInTheDocument(),
  );
}

const lastToast = () => showToast.mock.calls.at(-1)?.[0];

beforeEach(() => {
  push.mockClear();
  showToast.mockClear();
  query = new URLSearchParams();
  window.scrollTo = jest.fn();
  mockGetMyPosting.mockReset();
  mockUpdatePosting.mockReset();
});

describe("what a step owes", () => {
  it("asks each step only for the fields it edits", () => {
    const empty = form();

    expect(Object.keys(stepProblems("full", 1, empty))).toEqual([
      "job_title",
      "job_category",
    ]);
    expect(Object.keys(stepProblems("full", 2, empty))).toEqual([
      "description",
      "responsibilities",
    ]);
    expect(Object.keys(stepProblems("full", 4, empty))).toEqual([
      "city",
      "payment_type",
      "salary_min",
    ]);
    // Requirements, Screening and Review edit none of the marked fields.
    for (const step of [3, 5, 6]) {
      expect(stepProblems("full", step, empty)).toEqual({});
    }
  });

  it("asks quick post for all of them at once, in reading order", () => {
    expect(Object.keys(stepProblems("lite", 1, form()))).toEqual([
      "job_title",
      "job_category",
      "city",
      "payment_type",
      "salary_min",
      "description",
      "responsibilities",
    ]);
    expect(stepProblems("lite", 2, form())).toEqual({});
  });

  it("finds nothing wrong with a complete posting, paid or unpaid", () => {
    const complete = form({
      job_title: "Shuttle Driver",
      job_category: "driving-logistics",
      city: "Ottawa",
      salary_min: "22",
      salary_max: "26",
      payment_type: "hourly",
      description: "<p>Drive the route.</p>",
      responsibilities: "Drive the route",
    });
    expect(stepProblems("lite", 1, complete)).toEqual({});
    expect(
      stepProblems(
        "lite",
        1,
        form({ ...complete, salary_min: "", salary_max: "", payment_type: "volunteer" }),
      ),
    ).toEqual({});
  });

  it("keeps the messages each field has always shown", () => {
    expect(stepProblems("lite", 1, form({ description: "<p><br></p>" }))).toEqual({
      job_title: "Job title is required",
      job_category: "Category is required",
      city: "Location (city) is required",
      payment_type: "Choose a payment type",
      salary_min:
        "Add a salary or range, or set the payment type to Volunteer / Unpaid",
      description: "A job brief is required",
      responsibilities: "Add at least one responsibility",
    });
    expect(
      stepProblems("full", 4, form({ city: "Ottawa", payment_type: "hourly", salary_min: "30", salary_max: "20" })),
    ).toEqual({ salary_min: "Minimum salary cannot exceed maximum" });
  });
});

describe("a refusal laid over the form", () => {
  it("files a request field under the form field it is edited through", () => {
    expect(
      serverFieldProblems([
        { field: "role", message: "Role is too long" },
        { field: "salary_max", message: "Salary must be a non-negative number" },
        { field: "responsibilities.3", message: "Too long" },
      ]),
    ).toEqual({
      job_title: "Role is too long",
      salary_min: "Salary must be a non-negative number",
      responsibilities: "Too long",
    });
  });

  it("keeps the first reason the server gave for a field", () => {
    expect(
      serverFieldProblems([
        { field: "salary_min", message: VOLUNTEER_SALARY },
        { field: "salary_max", message: "Salary must be a non-negative number" },
      ]),
    ).toEqual({ salary_min: VOLUNTEER_SALARY });
  });

  it("leaves out a field the builder has no place to mark", () => {
    expect(
      serverFieldProblems([
        { field: "screening_questions.0.question", message: "Required" },
        { field: "unknown", message: "Minimum salary cannot exceed maximum salary" },
      ]),
    ).toEqual({});
  });

  /*
   * A refused field is shown by opening the step FIELD_STEP names and moving
   * focus to the element with the field's id. The type already makes sure
   * every marked field has a step in both modes. What it cannot say is
   * whether that step is the one that draws the field: mapped to the wrong
   * step, the builder would open a page with nothing marked on it.
   */
  const markedFields = (["full", "lite"] as const).flatMap((mode) =>
    (Object.keys(FIELD_STEP[mode]) as MarkedField[]).map(
      (field) => [mode, field] as const,
    ),
  );

  /** The step the builder draws for a step number that holds marked fields. */
  const drawStep = (mode: BuilderMode, step: number) => {
    const props = { formData: form(), errors: {}, onChange: () => {} };
    if (mode === "lite" && step === 1) {
      return renderWithIntl(<StepEssentials {...props} />);
    }
    if (mode === "full" && step === 1) {
      return renderWithIntl(<StepJobDetails {...props} />);
    }
    if (mode === "full" && step === 2) {
      return renderWithIntl(<StepDescription {...props} />);
    }
    if (mode === "full" && step === 4) {
      return renderWithIntl(<StepSalaryLocation {...props} onToggle={() => {}} />);
    }
    throw new Error(`The ${mode} builder edits no marked field on step ${step}`);
  };

  it.each(markedFields)(
    "draws %s builder field %s on the step it is filed under",
    (mode, field) => {
      drawStep(mode, FIELD_STEP[mode][field]);

      expect(document.getElementById(field)).not.toBeNull();
    },
  );
});

describe("publishing a posting the server refuses", () => {
  it("says the server's reason and opens the step that holds the field", async () => {
    const user = userEvent.setup();
    mockUpdatePosting.mockRejectedValue(refusal(["salary_min", VOLUNTEER_SALARY]));
    await loadDraft(
      companiesState({ companies: [NORTHLINE], approvedCompanies: [NORTHLINE] }),
    );
    await continueToReview(user);

    await user.click(screen.getByRole("button", { name: /publish job/i }));

    // The reason, not "Validation failed".
    await waitFor(() =>
      expect(lastToast()).toEqual({
        type: "error",
        title: "Publish failed",
        description: VOLUNTEER_SALARY,
      }),
    );
    // Back on Salary & Location, with the reason under the salary row.
    expect(screen.queryByText("Review Your Posting")).not.toBeInTheDocument();
    expect(screen.getByLabelText(/^minimum/i)).toBeInTheDocument();
    expect(screen.getByText(VOLUNTEER_SALARY)).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("does the same in quick post, whose fields are all on its first step", async () => {
    const user = userEvent.setup();
    mockUpdatePosting.mockRejectedValue(refusal(["role", "Role is too long"]));
    await loadDraft();

    await user.click(screen.getByRole("button", { name: /continue/i }));
    await waitFor(() =>
      expect(screen.getByText("Review Your Posting")).toBeInTheDocument(),
    );
    await user.click(screen.getByRole("button", { name: /publish job/i }));

    await waitFor(() =>
      expect(lastToast()).toMatchObject({ description: "Role is too long" }),
    );
    expect(screen.getByDisplayValue("Shuttle Driver")).toBeInTheDocument();
    expect(screen.getByText("Role is too long")).toBeInTheDocument();
  });

  it("moves focus to the refused field once its step is on screen", async () => {
    // Publish is pressed on the last step and vanishes with it. Focus used
    // to be left on nothing, so a keyboard user was returned to the top of
    // the page with the refused field somewhere below.
    const user = userEvent.setup();
    mockUpdatePosting.mockRejectedValue(refusal(["role", "Role is too long"]));
    await loadDraft(
      companiesState({ companies: [NORTHLINE], approvedCompanies: [NORTHLINE] }),
    );
    await continueToReview(user);

    await user.click(screen.getByRole("button", { name: /publish job/i }));

    await waitFor(() =>
      expect(screen.getByDisplayValue("Shuttle Driver")).toHaveFocus(),
    );
  });

  it("says the reason for a field it cannot mark, and stays where it is", async () => {
    const user = userEvent.setup();
    mockUpdatePosting.mockRejectedValue(
      refusal(["screening_questions.0.question", "A question needs its wording"]),
    );
    await loadDraft();

    await user.click(screen.getByRole("button", { name: /continue/i }));
    await waitFor(() =>
      expect(screen.getByText("Review Your Posting")).toBeInTheDocument(),
    );
    await user.click(screen.getByRole("button", { name: /publish job/i }));

    await waitFor(() =>
      expect(lastToast()).toMatchObject({
        title: "Publish failed",
        description: "A question needs its wording",
      }),
    );
    expect(screen.getByText("Review Your Posting")).toBeInTheDocument();
  });

  it("still shows the server's message for a refusal that names no field", async () => {
    const user = userEvent.setup();
    mockUpdatePosting.mockRejectedValue(
      new ApiError(403, "Your company is on hold"),
    );
    await loadDraft();

    await user.click(screen.getByRole("button", { name: /continue/i }));
    await waitFor(() =>
      expect(screen.getByText("Review Your Posting")).toBeInTheDocument(),
    );
    await user.click(screen.getByRole("button", { name: /publish job/i }));

    await waitFor(() =>
      expect(lastToast()).toEqual({
        type: "error",
        title: "Publish failed",
        description: "Your company is on hold",
      }),
    );
    expect(screen.getByText("Review Your Posting")).toBeInTheDocument();
  });
});

describe("saving a draft the server refuses", () => {
  it("says the server's reason and marks the field", async () => {
    const user = userEvent.setup();
    mockUpdatePosting.mockRejectedValue(refusal(["salary_min", VOLUNTEER_SALARY]));
    await loadDraft();

    await user.click(screen.getByRole("button", { name: /save as draft/i }));

    await waitFor(() =>
      expect(lastToast()).toEqual({
        type: "error",
        title: "Couldn't save draft",
        description: VOLUNTEER_SALARY,
      }),
    );
    expect(screen.getByText(VOLUNTEER_SALARY)).toBeInTheDocument();
  });
});
