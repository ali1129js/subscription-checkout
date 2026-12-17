import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { describe, expect, it } from "vitest";
import { App } from "../App";
import { SUCCESS_PAN_GROUPS } from "../domain/payment";
import { STRINGS } from "../lib/i18n";

const strings = STRINGS.en;
const NOW = new Date("2026-11-22T12:00:00.000Z");

// jsdom has no layout, so colour contrast cannot be judged here. Every other rule of these tags
// runs, and no rule is switched off to make the test pass.
const OPTIONS: axe.RunOptions = {
  runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
  rules: { "color-contrast": { enabled: false } },
};

async function violations(): Promise<string[]> {
  const results = await axe.run(document.body, OPTIONS);
  return results.violations.map(
    (v) => v.id + " (" + v.impact + "): " + v.nodes.map((n) => n.target.join(" ")).join(" | "),
  );
}

function renderCheckout() {
  return render(<App paymentDelayMs={0} now={NOW} />);
}

async function fillDetails(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(strings.nameLabel), "Ada Lovelace");
  await user.type(screen.getByLabelText(strings.emailLabel), "ada@example.com");
  await user.click(screen.getByRole("checkbox", { name: strings.termsLabel }));
}

describe("axe: the four checkout steps (SUB-11)", () => {
  it("finds no violations on the plan step", async () => {
    renderCheckout();
    expect(screen.getByRole("heading", { name: strings.planHeading })).toBeInTheDocument();
    expect(await violations()).toEqual([]);
  });

  it("finds no violations on the details step", async () => {
    const user = userEvent.setup();
    renderCheckout();
    await user.click(screen.getByRole("button", { name: strings.continue }));
    expect(screen.getByRole("heading", { name: strings.detailsHeading })).toBeInTheDocument();
    expect(await violations()).toEqual([]);
  });

  it("finds no violations on the details step with validation errors shown", async () => {
    const user = userEvent.setup();
    renderCheckout();
    await user.click(screen.getByRole("button", { name: strings.continue }));
    await user.click(screen.getByRole("button", { name: strings.continue }));
    expect(screen.getByText(strings.nameError)).toBeInTheDocument();
    expect(screen.getByText(strings.emailError)).toBeInTheDocument();
    expect(screen.getByText(strings.termsError)).toBeInTheDocument();
    expect(await violations()).toEqual([]);
  });

  it("finds no violations on the payment step", async () => {
    const user = userEvent.setup();
    renderCheckout();
    await user.click(screen.getByRole("button", { name: strings.continue }));
    await fillDetails(user);
    await user.click(screen.getByRole("button", { name: strings.continue }));
    expect(screen.getByRole("heading", { name: strings.paymentHeading })).toBeInTheDocument();
    expect(await violations()).toEqual([]);
  });

  it("finds no violations on the payment step with validation errors shown", async () => {
    const user = userEvent.setup();
    renderCheckout();
    await user.click(screen.getByRole("button", { name: strings.continue }));
    await fillDetails(user);
    await user.click(screen.getByRole("button", { name: strings.continue }));
    await user.click(screen.getByRole("button", { name: strings.payNow }));
    expect(screen.getByText(strings.panError)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: strings.paymentHeading })).toBeInTheDocument();
    expect(await violations()).toEqual([]);
  });

  it("finds no violations on the confirmation step", async () => {
    const user = userEvent.setup();
    renderCheckout();
    await user.click(screen.getByRole("button", { name: strings.continue }));
    await fillDetails(user);
    await user.click(screen.getByRole("button", { name: strings.continue }));
    await user.type(screen.getByLabelText(strings.panLabel), SUCCESS_PAN_GROUPS.join(""));
    await user.type(screen.getByLabelText(strings.expiryLabel), "12/27");
    await user.type(screen.getByLabelText(strings.cvcLabel), "123");
    await user.click(screen.getByRole("button", { name: strings.payNow }));
    expect(
      await screen.findByRole("heading", { name: strings.confirmHeading }),
    ).toBeInTheDocument();
    expect(await violations()).toEqual([]);
  });

  it("reports a violation when an image without alt text is added", async () => {
    renderCheckout();
    const img = document.createElement("img");
    img.src = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
    document.querySelector("main")?.appendChild(img);
    expect((await violations()).some((v) => v.startsWith("image-alt"))).toBe(true);
  });
});
