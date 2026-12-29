/** Codes with the shape of real ones, and nobody's. */
export const CODES = Array.from(
  { length: 10 },
  (_, index) => `sampl-e00${String(index).padStart(2, "0")}`,
);

/** An authenticator app's setup, for no account. */
export const SETUP_KEY = "SAMP LEKE YSAM PLEK";
export const SETUP = `otpauth://totp/Aikuora:name%40example.com?secret=${SETUP_KEY.replaceAll(" ", "")}&issuer=Aikuora`;

export const SESSIONS = [
  { name: "Chrome on macOS", used: "now", phone: false, here: true },
  { name: "Safari on iPhone", used: "12 minutes ago", phone: true, here: false },
  { name: "Firefox on Windows", used: "41 minutes ago", phone: false, here: false },
];
