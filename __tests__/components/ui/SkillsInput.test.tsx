/**
 * Tests for SkillsInput — the pill multi-select that replaced the free-text
 * skills field. Covers picking a suggestion, adding a custom skill, removing a
 * pill, and the max cap.
 */
import React from "react";
import {
  renderWithIntl as render,
  screen,
} from "@/test-utils/renderWithIntl";
import userEvent from "@testing-library/user-event";
import { SkillsInput } from "@/components/ui/SkillsInput";

const setup = (props: Partial<React.ComponentProps<typeof SkillsInput>> = {}) => {
  const onChange = jest.fn();
  const user = userEvent.setup();
  render(<SkillsInput value={[]} onChange={onChange} {...props} />);
  return { onChange, user };
};

describe("SkillsInput", () => {
  it("renders selected skills as removable pills", () => {
    setup({ value: ["Project Management"] });
    expect(screen.getByText("Project Management")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove Project Management" }),
    ).toBeInTheDocument();
  });

  it("adds a skill picked from the suggestions", async () => {
    const { onChange, user } = setup();
    await user.type(screen.getByRole("combobox"), "Project");
    await user.click(
      screen.getByRole("button", { name: "Project Management" }),
    );
    expect(onChange).toHaveBeenCalledWith(["Project Management"]);
  });

  it("adds a custom skill that isn't in the collection", async () => {
    const { onChange, user } = setup();
    await user.type(screen.getByRole("combobox"), "Underwater Basket Weaving");
    await user.click(
      screen.getByRole("button", { name: /Underwater Basket Weaving/ }),
    );
    expect(onChange).toHaveBeenCalledWith(["Underwater Basket Weaving"]);
  });

  it("removes a pill", async () => {
    const { onChange, user } = setup({ value: ["React", "Node"] });
    await user.click(screen.getByRole("button", { name: "Remove React" }));
    expect(onChange).toHaveBeenCalledWith(["Node"]);
  });

  it("does not add a duplicate skill", async () => {
    const { onChange, user } = setup({ value: ["Data Analysis"] });
    await user.type(screen.getByRole("combobox"), "Data Analysis");
    // The already-selected skill is filtered out of the suggestions.
    expect(
      screen.queryByRole("button", { name: "Data Analysis" }),
    ).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("disables input once the max is reached", () => {
    setup({ value: ["A", "B"], max: 2 });
    expect(screen.getByRole("combobox")).toBeDisabled();
  });
});

describe("SkillsInput in French", () => {
  const french = (value: string[] = []) => {
    const onChange = jest.fn();
    render(<SkillsInput value={value} onChange={onChange} />, {
      locale: "fr",
    });
    return { onChange, user: userEvent.setup() };
  };

  it("shows French names and keeps the stored English one", async () => {
    const { onChange, user } = french();
    await user.type(screen.getByRole("combobox"), "gestion de proj");
    await user.click(
      screen.getByRole("button", { name: "Gestion de projet" }),
    );
    expect(onChange).toHaveBeenCalledWith(["Project Management"]);
  });

  it("stores the English name when the French one is typed in full", async () => {
    const { onChange, user } = french();
    await user.type(screen.getByRole("combobox"), "soudage{Enter}");
    expect(onChange).toHaveBeenCalledWith(["Welding"]);
  });

  it("labels a stored skill in French and leaves a custom one as typed", () => {
    french(["Welding", "Underwater Basket Weaving"]);
    expect(
      screen.getByRole("button", { name: "Retirer Soudage" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Underwater Basket Weaving")).toBeInTheDocument();
    expect(screen.queryByText("Welding")).not.toBeInTheDocument();
  });
});
