/**
 * Small rules that were each a recorded gap (closed 2026-12-11).
 */
import { PASSWORD_RULES, passwordProblem } from "@/lib/validation";
import {
  cleanFaqs,
  cleanStages,
  linesToList,
  listForUpdate,
} from "@/components/pages/dashboard/postings/jobForm";
import { saveApplicationDraft, getApplicationDraft } from "@/lib/applicationDrafts";

const upsertDraft = jest.fn((jobId: string, data: Record<string, unknown>) => {
  void jobId;
  void data;
  return Promise.resolve({});
});
const getDraft = jest.fn();

jest.mock("@/lib/api/job-search", () => ({
  getDrafts: jest.fn(),
  deleteDraft: jest.fn(),
  getDraft: (jobId: string) => getDraft(jobId),
  upsertDraft: (jobId: string, data: Record<string, unknown>) =>
    upsertDraft(jobId, data),
}));

describe("the password rule", () => {
  it("accepts a password with no special character, as the server does", () => {
    expect(passwordProblem("Abcdefg1")).toBeNull();
  });

  it("names the first rule a password breaks", () => {
    expect(passwordProblem("Ab1")).toBe("Password must be at least 8 characters");
    expect(passwordProblem("abcdefg1")).toMatch(/uppercase/);
    expect(passwordProblem("ABCDEFG1")).toMatch(/lowercase/);
    expect(passwordProblem("Abcdefgh")).toMatch(/number/);
  });

  it("has no rule about special characters", () => {
    expect(PASSWORD_RULES.map((r) => r.label).join(" ")).not.toMatch(/special/i);
  });
});

describe("list fields on a job posting", () => {
  it("omits an empty list on a new posting", () => {
    expect(listForUpdate(cleanFaqs([]), false)).toBeUndefined();
    expect(listForUpdate(linesToList("  \n "), false)).toBeUndefined();
  });

  it("sends an empty list on an edit, so the server clears the column", () => {
    expect(listForUpdate(cleanFaqs([]), true)).toEqual([]);
    expect(listForUpdate(cleanStages(["  "]), true)).toEqual([]);
    expect(listForUpdate(linesToList(""), true)).toEqual([]);
  });

  it("leaves a list that has items alone either way", () => {
    expect(listForUpdate(cleanStages(["Phone screen"]), true)).toEqual(["Phone screen"]);
    expect(listForUpdate(cleanStages(["Phone screen"]), false)).toEqual(["Phone screen"]);
  });
});

describe("application drafts", () => {
  beforeEach(() => {
    upsertDraft.mockClear();
    getDraft.mockReset();
  });

  it("saves the cover letter, the links and the saved resume choice", async () => {
    await saveApplicationDraft("job-1", {
      jobId: "job-1",
      coverLetter: "I have cooked for two hundred people a day.",
      portfolioUrl: "https://example.com/portfolio",
      personalWebsite: "https://example.com",
      resumeDocumentId: "doc-9",
    });
    expect(upsertDraft).toHaveBeenCalledWith(
      "job-1",
      expect.objectContaining({
        cover_letter: "I have cooked for two hundred people a day.",
        portfolio_url: "https://example.com/portfolio",
        personal_website: "https://example.com",
        resume_document_id: "doc-9",
      }),
    );
  });

  it("gives them back when the draft is loaded", async () => {
    getDraft.mockResolvedValue({
      job_id: "job-1",
      cover_letter: "Dear hiring team",
      portfolio_url: "https://example.com/portfolio",
      personal_website: "",
      resume_document_id: "doc-9",
      selected_skills: [],
    });
    const draft = await getApplicationDraft("job-1");
    expect(draft).toMatchObject({
      coverLetter: "Dear hiring team",
      portfolioUrl: "https://example.com/portfolio",
      resumeDocumentId: "doc-9",
    });
    expect(draft?.personalWebsite).toBeUndefined();
  });
});
