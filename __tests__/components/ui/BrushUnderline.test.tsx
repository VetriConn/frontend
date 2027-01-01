/**
 * The brush underline must not hold its phrase on one line.
 *
 * It carried `white-space: nowrap`, and an element that cannot wrap sets the
 * minimum width of everything around it. Measured in a browser at 320px with
 * the site's Extra-large text size, the news headline phrase "federal
 * departments" was 306px wide and pushed the page 15px sideways, and the
 * French jobs headline "poste qui vous convient" was cut off at the edge of
 * its section. jsdom has no layout, so this holds the class that did it.
 */
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import BrushUnderline from "@/components/ui/BrushUnderline";

describe("BrushUnderline", () => {
  it("lets a phrase wrap", () => {
    render(<BrushUnderline>poste qui vous convient</BrushUnderline>);

    const phrase = screen.getByText("poste qui vous convient");
    const wrapper = phrase.parentElement as HTMLElement;
    expect(wrapper).not.toHaveClass("whitespace-nowrap");
    expect(phrase).not.toHaveClass("whitespace-nowrap");
    // Still a box of its own, so the stroke is placed against the phrase.
    expect(wrapper).toHaveClass("relative", "inline-block");
  });

  it("keeps the stroke out of the accessible name", () => {
    const { container } = render(<BrushUnderline>veterans</BrushUnderline>);

    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(container).toHaveTextContent(/^veterans$/);
  });

  it("passes a caller's classes through", () => {
    render(<BrushUnderline className="text-primary">retirees</BrushUnderline>);

    expect(screen.getByText("retirees").parentElement).toHaveClass("text-primary");
  });
});
