// Signs a person in at the project's provider, with OpenID Connect: the proof it gives is what the
// app trades for a token of Aikuora's.
import * as oauth from "oauth4webapi";

/** One of the settings `aikuora dev` gives the app. */
export function setting(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === "") throw new Error(`${name} is not set`);
  return value;
}

/** Where a browser finds this app. Once it is hosted, put its https address here. */
export const ADDRESS = `http://localhost:${setting("PORT")}`;

const CALLBACK = `${ADDRESS}/callback`;
const SECOND = 1000;
const issuer = new URL(setting("AIKUORA_ISSUER"));
const app = { client_id: setting("AIKUORA_CLIENT_ID") };
const secret = oauth.ClientSecretBasic(setting("AIKUORA_CLIENT_SECRET"));
// Plain http is only for a sign-in on this computer.
const options = {
  [oauth.allowInsecureRequests]: ["localhost", "127.0.0.1"].includes(issuer.hostname),
};

/** What the app remembers while the person is away signing in. */
export interface Pending {
  readonly state: string;
  readonly nonce: string;
  readonly verifier: string;
}

/** Proof of who the person is, until when it is good, and what renews it. */
export interface Proof {
  readonly idToken: string;
  readonly expiresAt: number;
  readonly refreshToken: string;
}

async function provider(): Promise<oauth.AuthorizationServer> {
  return oauth.processDiscoveryResponse(issuer, await oauth.discoveryRequest(issuer, options));
}

function proofOf(answer: oauth.TokenEndpointResponse, kept = ""): Proof {
  const claims = oauth.getValidatedIdTokenClaims(answer);
  if (claims === undefined || answer.id_token === undefined) throw new Error("no ID token came");
  const refreshToken = answer.refresh_token ?? kept;
  return { idToken: answer.id_token, expiresAt: claims.exp * SECOND, refreshToken };
}

/** Where to send the browser, and what to remember until it comes back. */
export async function startSignIn(): Promise<{ url: string; pending: Pending }> {
  const pending = {
    state: oauth.generateRandomState(),
    nonce: oauth.generateRandomNonce(),
    verifier: oauth.generateRandomCodeVerifier(),
  };
  const url = new URL((await provider()).authorization_endpoint ?? "");
  url.search = new URLSearchParams({
    client_id: app.client_id,
    redirect_uri: CALLBACK,
    response_type: "code",
    scope: "openid email offline_access",
    state: pending.state,
    nonce: pending.nonce,
    code_challenge: await oauth.calculatePKCECodeChallenge(pending.verifier),
    code_challenge_method: "S256",
  }).toString();
  return { url: url.href, pending };
}

/** Who signed in, once the browser is back at `/callback`. */
export async function endSignIn(url: URL, pending: Pending): Promise<Proof> {
  const server = await provider();
  const { state, nonce, verifier } = pending;
  const code = oauth.validateAuthResponse(server, app, url, state);
  const grant = oauth.authorizationCodeGrantRequest;
  const answer = await grant(server, app, secret, code, CALLBACK, verifier, options);
  const checks = { expectedNonce: nonce, requireIdToken: true };
  return proofOf(await oauth.processAuthorizationCodeResponse(server, app, answer, checks));
}

/** The sign-in cannot be renewed, so the person has to sign in again. */
export class SignInOver extends Error {}

/** A new proof of the same person, with no new sign-in. It fails once the sign-in is over. */
export async function renew({ refreshToken }: Proof): Promise<Proof> {
  // Some providers give nothing to renew with.
  if (refreshToken === "") throw new SignInOver();
  const server = await provider();
  const answer = await oauth.refreshTokenGrantRequest(server, app, secret, refreshToken, options);
  return proofOf(await oauth.processRefreshTokenResponse(server, app, answer), refreshToken);
}
