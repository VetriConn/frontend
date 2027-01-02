/**
 * The date spans education and work history print.
 *
 * Worth pinning because the four branches read as obvious and are not, and
 * "no start but an end" is the one everybody forgets.
 */
import { createElement } from "react";
import { renderWithIntl, screen } from "@/test-utils/renderWithIntl";
import { EducationCard } from "@/components/ui/EducationCard";
import { WorkExperienceCard } from "@/components/ui/WorkExperienceCard";

const noop = () => {};

const education = (start_year?: string, end_year?: string) =>
  renderWithIntl(
    createElement(EducationCard, {
      education: [
        {
          institution: "RMC",
          degree: "BSc",
          field_of_study: "History",
          start_year,
          end_year,
        },
      ],
      onAdd: noop,
      onEdit: noop,
      onDelete: noop,
    }),
  );

const experience = (start_date?: string, end_date?: string) =>
  renderWithIntl(
    createElement(WorkExperienceCard, {
      experiences: [
        { company: "Acme", position: "Clerk", start_date, end_date },
      ],
      onAdd: noop,
      onEdit: noop,
      onDelete: noop,
    }),
  );

describe("education and work history date spans", () => {
  it("joins a start and an end with the word to", () => {
    education("2019", "2023");
    expect(screen.getByText("2019 to 2023")).toBeTruthy();
  });

  it("says Present when there is no end", () => {
    education("2019");
    expect(screen.getByText("2019 to Present")).toBeTruthy();
  });

  it("returns the end alone when there is no start", () => {
    education(undefined, "2023");
    expect(screen.getByText("2023")).toBeTruthy();
  });

  it("prints no span when there is neither", () => {
    const { container } = education();
    expect(container.textContent).not.toMatch(/Present|\bto\b|\d{4}/);
  });

  it("writes work history as month and year, without a dash", () => {
    experience("2019-03-01", "2023-05-01");
    expect(screen.getByText("Mar 2019 to May 2023")).toBeTruthy();
  });

  it("says Present for a current job", () => {
    experience("2026-05-11T15:45:00.000Z");
    expect(screen.getByText("May 2026 to Present")).toBeTruthy();
  });

  it("leaves out a date that is not one", () => {
    const { container } = experience("2026-13-45", "");
    expect(container.textContent).not.toMatch(/Invalid|NaN|Present/);
  });
});
