import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "../App";
import { STRINGS } from "../lib/i18n";

const strings = STRINGS.en;
const NOW = new Date("2026-11-22T12:00:00.000Z");

function renderCheckout() {
  return render(<App paymentDelayMs={0} now={NOW} />);
}

describe("Step heading focus", () => {
  it("does not steal focus on the first render, also when the URL names a step", () => {
    window.history.replaceState(null, "", "/?step=details");
    renderCheckout();
    expect(screen.getByRole("heading", { name: strings.detailsHeading })).not.toHaveFocus();
    expect(document.body).toHaveFocus();
  });

  it("focuses the next step heading after Continue", async () => {
    const user = userEvent.setup();
    renderCheckout();
    expect(screen.getByRole("heading", { name: strings.planHeading })).not.toHaveFocus();
    await user.click(screen.getByRole("button", { name: strings.continue }));
    expect(screen.getByRole("heading", { name: strings.detailsHeading })).toHaveFocus();
  });

  it("focuses the previous step heading after the wizard Back button", async () => {
    const user = userEvent.setup();
    renderCheckout();
    await user.click(screen.getByRole("button", { name: strings.continue }));
    await user.click(screen.getByRole("button", { name: strings.back }));
    expect(screen.getByRole("heading", { name: strings.planHeading })).toHaveFocus();
  });

  it("focuses the step heading after the browser Back and Forward buttons", async () => {
    const user = userEvent.setup();
    renderCheckout();
    await user.click(screen.getByRole("button", { name: strings.continue }));
    expect(screen.getByRole("heading", { name: strings.detailsHeading })).toHaveFocus();

    window.history.back();
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: strings.planHeading })).toHaveFocus(),
    );

    window.history.forward();
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: strings.detailsHeading })).toHaveFocus(),
    );
  });

  it("keeps focus on the field when only a field inside the same step changes", async () => {
    const user = userEvent.setup();
    renderCheckout();
    await user.click(screen.getByRole("button", { name: strings.continue }));
    const name = screen.getByLabelText(strings.nameLabel);
    await user.type(name, "Ada");
    expect(name).toHaveFocus();
    expect(screen.getByRole("heading", { name: strings.detailsHeading })).not.toHaveFocus();
  });
});
