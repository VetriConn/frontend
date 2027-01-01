/**
 * Submitting an application leaves the draft to the server.
 *
 * The server deletes a person's draft for a job as part of accepting their
 * application to it. The form used to follow its own successful submit with
 * a delete of the same draft, which by then was always answered 404 "Draft
 * not found": a request whose only possible outcome was an error, awaited
 * before the success screen was shown.
 *
 * What is mocked is the HTTP layer under lib/applicationDrafts, so this
 * asserts on the request that would leave the browser and not on which
 * helper the form happens to call.
 *
 * The second half is the other direction of the same contract. The server
 * refuses a draft with the answers an application to that job would get:
 * 409 "You have already applied to this job", 403 for the person's own
 * posting, 400 for a listing applied to on another site, 404 for a job that
 * is gone. The form caught every failure and showed one toast that said to
 * try again, which can never work for those four. It now shows the server's
 * sentence for them, keeps its own sentence for a dropped connection or a
 * server fault, and stops offering to save a draft once it has been told the
 * person already applied.
 */

import {
  renderWithIntl as render,
  screen,
  waitFor,
} from "@/test-utils/renderWithIntl";
import userEvent from "@testing-library/user-event";
import JobApplicationForm from "@/components/pages/jobs/JobApplicationForm";
import { submitJobApplication } from "@/lib/api";
import { ApiError } from "@/lib/api/client";
import { deleteDraft, getDraft, upsertDraft } from "@/lib/api/job-search";
import type { Job } from "@/types/job";

const showToast = jest.fn();

jest.mock("@/components/ui/Toaster", () => ({
  useToaster: () => ({ showToast }),
}));

// The real field is a lazy chunk with libphonenumber behind it. The form
// only needs the number it was prefilled with.
jest.mock("@/components/ui/PhoneField.lazy", () => ({
  PhoneField: ({ value }: { value: string }) => (
    <input aria-label="Phone" readOnly value={value} />
  ),
}));

jest.mock("@/lib/api", () => ({ submitJobApplication: jest.fn() }));

jest.mock("@/lib/api/job-search", () => ({
  getDraft: jest.fn(),
  getDrafts: jest.fn(),
  upsertDraft: jest.fn(),
  deleteDraft: jest.fn(),
}));

const mockedSubmit = submitJobApplication as jest.MockedFunction<
  typeof submitJobApplication
>;
const mockedGetDraft = getDraft as jest.MockedFunction<typeof getDraft>;
const mockedUpsertDraft = upsertDraft as jest.MockedFunction<typeof upsertDraft>;
const mockedDeleteDraft = deleteDraft as jest.MockedFunction<typeof deleteDraft>;

const JOB: Job = {
  id: "shuttle-driver-abc",
  role: "Shuttle Driver",
  company_name: "Northline Logistics",
  company_logo: "",
  location: "Ottawa, ON",
  tags: [],
  summary: "Drive the scheduled shuttle route.",
  responsibilities: [],
  qualifications: [],
};

const PROFILE = {
  full_name: "Omar Haddad",
  email: "omar@example.com",
  phone_number: "+16135550123",
};

/** The sentence the API answers a second application or its draft with. */
const ALREADY_APPLIED = "You have already applied to this job";

beforeEach(() => {
  showToast.mockReset();
  mockedSubmit.mockReset();
  mockedGetDraft.mockReset();
  mockedGetDraft.mockResolvedValue(null);
  mockedUpsertDraft.mockReset();
  mockedDeleteDraft.mockReset();
  window.scrollTo = jest.fn();
});

describe("submitting an application", () => {
  it("sends the application and does not ask for the draft to be deleted", async () => {
    const user = userEvent.setup();
    mockedSubmit.mockResolvedValue(
      {} as Awaited<ReturnType<typeof submitJobApplication>>,
    );
    render(<JobApplicationForm job={JOB} userProfile={PROFILE} />);

    await user.click(screen.getByRole("button", { name: /review & submit/i }));
    await user.click(
      screen.getByRole("button", { name: /submit application/i }),
    );

    expect(
      await screen.findByText("Application Submitted Successfully"),
    ).toBeInTheDocument();
    expect(mockedSubmit).toHaveBeenCalledTimes(1);
    expect(mockedSubmit.mock.calls[0][0]).toBe(JOB.id);
    expect(mockedDeleteDraft).not.toHaveBeenCalled();
  });

  it("does not ask for it after a refused application either", async () => {
    const user = userEvent.setup();
    mockedSubmit.mockRejectedValue(new Error("You have already applied"));
    render(<JobApplicationForm job={JOB} userProfile={PROFILE} />);

    await user.click(screen.getByRole("button", { name: /review & submit/i }));
    await user.click(
      screen.getByRole("button", { name: /submit application/i }),
    );

    await waitFor(() => expect(mockedSubmit).toHaveBeenCalledTimes(1));
    expect(
      screen.queryByText("Application Submitted Successfully"),
    ).not.toBeInTheDocument();
    expect(mockedDeleteDraft).not.toHaveBeenCalled();
  });
});

describe("saving a draft", () => {
  // The form logs the failure it caught. That is expected in every case
  // below and would only be noise in the run.
  let logged: jest.SpyInstance;
  beforeEach(() => {
    logged = jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    logged.mockRestore();
  });

  const saveButton = () =>
    screen.queryByRole("button", { name: "Save and Finish Later" });

  /** Presses Save and Finish Later and waits for the one toast it causes. */
  async function pressSave(name = "Save and Finish Later") {
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name }));
    await waitFor(() => expect(showToast).toHaveBeenCalledTimes(1));
    return showToast.mock.calls[0][0] as {
      type: string;
      title: string;
      description: string;
    };
  }

  it("says the draft was saved when it was", async () => {
    mockedUpsertDraft.mockResolvedValue(
      {} as Awaited<ReturnType<typeof upsertDraft>>,
    );
    render(<JobApplicationForm job={JOB} userProfile={PROFILE} />);

    expect(await pressSave()).toEqual({
      type: "success",
      title: "Draft saved",
      description: "You can continue this application later.",
    });
    expect(mockedUpsertDraft.mock.calls[0][0]).toBe(JOB.id);
    expect(saveButton()).toBeInTheDocument();
  });

  it("shows the server's sentence for a 409, and not 'try again'", async () => {
    mockedUpsertDraft.mockRejectedValue(new ApiError(409, ALREADY_APPLIED));
    render(<JobApplicationForm job={JOB} userProfile={PROFILE} />);

    const toast = await pressSave();
    expect(toast).toEqual({
      type: "error",
      title: "Save failed",
      description: ALREADY_APPLIED,
    });
    expect(`${toast.title} ${toast.description}`).not.toMatch(/try again/i);
  });

  it("stops offering to save a draft once a 409 has said they applied", async () => {
    mockedUpsertDraft.mockRejectedValue(new ApiError(409, ALREADY_APPLIED));
    render(<JobApplicationForm job={JOB} userProfile={PROFILE} />);
    expect(saveButton()).toBeInTheDocument();

    await pressSave();

    await waitFor(() => expect(saveButton()).not.toBeInTheDocument());
    // The rest of the form is still there: only the draft is off the table.
    expect(
      screen.getByRole("button", { name: /review & submit/i }),
    ).toBeInTheDocument();
  });

  it.each([
    [400, "This job is applied to on the employer's own site. Use the application link on the listing."],
    [403, "You can't apply to your own job posting"],
    [404, "Job not found"],
  ])(
    "shows the server's sentence for a %i, which trying again cannot change",
    async (status, sentence) => {
      mockedUpsertDraft.mockRejectedValue(new ApiError(status, sentence));
      render(<JobApplicationForm job={JOB} userProfile={PROFILE} />);

      const toast = await pressSave();
      expect(toast).toEqual({
        type: "error",
        title: "Save failed",
        description: sentence,
      });
      expect(toast.description).not.toMatch(/try again/i);
      // Not a 409: nothing here says the person has applied.
      expect(saveButton()).toBeInTheDocument();
    },
  );

  it("keeps its own toast for a network failure, and keeps the button", async () => {
    // What lib/api/client throws when the request never reached the server.
    mockedUpsertDraft.mockRejectedValue(
      new Error(
        "Network error: Unable to connect to the server. Please try again.",
      ),
    );
    render(<JobApplicationForm job={JOB} userProfile={PROFILE} />);

    expect(await pressSave()).toEqual({
      type: "error",
      title: "Save failed",
      description: "Couldn't save draft. Please try again.",
    });
    expect(saveButton()).toBeInTheDocument();
  });

  it("keeps its own toast for a server fault", async () => {
    mockedUpsertDraft.mockRejectedValue(
      new ApiError(500, "Failed to save draft"),
    );
    render(<JobApplicationForm job={JOB} userProfile={PROFILE} />);

    expect((await pressSave()).description).toBe(
      "Couldn't save draft. Please try again.",
    );
    expect(saveButton()).toBeInTheDocument();
  });

  it("stops offering it when a submission is refused with a 409 too", async () => {
    const user = userEvent.setup();
    mockedSubmit.mockRejectedValue(new ApiError(409, ALREADY_APPLIED));
    render(<JobApplicationForm job={JOB} userProfile={PROFILE} />);

    await user.click(screen.getByRole("button", { name: /review & submit/i }));
    expect(saveButton()).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: /submit application/i }),
    );

    await waitFor(() => expect(saveButton()).not.toBeInTheDocument());
    expect(showToast).toHaveBeenCalledWith({
      type: "error",
      title: "Your application wasn't submitted",
      description: ALREADY_APPLIED,
    });
  });

  it("leaves the button when a submission fails for another reason", async () => {
    const user = userEvent.setup();
    mockedSubmit.mockRejectedValue(new ApiError(404, "Job not found"));
    render(<JobApplicationForm job={JOB} userProfile={PROFILE} />);

    await user.click(screen.getByRole("button", { name: /review & submit/i }));
    await user.click(
      screen.getByRole("button", { name: /submit application/i }),
    );

    await waitFor(() => expect(showToast).toHaveBeenCalledTimes(1));
    expect(saveButton()).toBeInTheDocument();
  });

  it("in French, shows the server's sentence as it arrived under a French title", async () => {
    // The API answers in English in both languages, by decision. The form
    // does not translate or reword what it is told.
    mockedUpsertDraft.mockRejectedValue(new ApiError(409, ALREADY_APPLIED));
    render(<JobApplicationForm job={JOB} userProfile={PROFILE} />, {
      locale: "fr",
    });

    expect(await pressSave("Enregistrer et terminer plus tard")).toEqual({
      type: "error",
      title: "Échec de l'enregistrement",
      description: ALREADY_APPLIED,
    });
    await waitFor(() =>
      expect(
        screen.queryByRole("button", {
          name: "Enregistrer et terminer plus tard",
        }),
      ).not.toBeInTheDocument(),
    );
  });

  it("in French, says its own sentence in French for a network failure", async () => {
    mockedUpsertDraft.mockRejectedValue(new Error("Failed to fetch"));
    render(<JobApplicationForm job={JOB} userProfile={PROFILE} />, {
      locale: "fr",
    });

    expect(await pressSave("Enregistrer et terminer plus tard")).toEqual({
      type: "error",
      title: "Échec de l'enregistrement",
      description: "Impossible d'enregistrer le brouillon. Veuillez réessayer.",
    });
  });
});
