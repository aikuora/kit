import { expect, it } from "vite-plus/test";

import { shows } from "./page.ts";

const message = '/open_ticket {"subject":"The lift is stuck","urgency":"right away"}';
const values = ["The lift is stuck", "right away"];

it("finds what waits in what the page shows, and not in the message it repeats", () => {
  const repeated = `You: ${message}\n`;
  expect(shows(`${repeated}Approve?`, message, values)).toBe(false);
  expect(shows(`${repeated}subject: The lift is stuck\nApprove`, message, values)).toBe(false);
  const whole = `${repeated}subject: The lift is stuck\nurgency: right away\nApprove`;
  expect(shows(whole, message, values)).toBe(true);
  // A narrow page breaks the lines of both.
  const narrow = `You: ${message.replace("lift is", "lift\nis")}\nApprove`;
  expect(shows(narrow, message, values)).toBe(false);
});
