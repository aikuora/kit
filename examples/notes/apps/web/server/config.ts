// What the app's server is told by its environment, checked once at start so it never runs with a
// setting it cannot use: the platform and project it talks to, the provider it signs people in at
// with its client id and secret there, the secret the project admin was shown when they added the
// app, the port and the address it listens at, and its own address as a browser reaches it.

/** The port the server listens on when `PORT` is not set. */
const DEFAULT_PORT = 8080;

/**
 * The app's own setting: its address as a browser reaches it, where that is not this machine's
 * `localhost` and the port it listens on, as once it is hosted.
 */
const ADDRESS = "NOTES_ADDRESS";

/** The hosts a browser may reach over plain HTTP: only this machine's, as in a local run. */
const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface Config {
  /** The app's origin as a browser reaches it, such as `https://notes.acme.example`. */
  readonly address: URL;
  readonly port: number;
  /** The address it listens at, or every one of this machine when not set, as once hosted. */
  readonly host: string | undefined;
  /** The platform's address, such as `https://aikuora.acme.example`. */
  readonly platform: string;
  /** The project's id. */
  readonly project: string;
  /** The provider's issuer, exactly as its ID tokens name it. */
  readonly issuer: URL;
  /** The app's client id at the provider, which the project lists. */
  readonly clientId: string;
  /** The app's secret at the provider. */
  readonly clientSecret: string;
  /** The secret the project admin was shown when they added the app. */
  readonly appSecret: string;
}

/** A setting the server cannot start with. */
export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

type Environment = Readonly<Record<string, string | undefined>>;

function required(env: Environment, name: string): string {
  const value = env[name]?.trim();
  if (value === undefined || value === "") throw new ConfigError(`${name} is not set`);
  return value;
}

/** An address a browser goes to: https, or plain HTTP only on this machine, as in a local run. */
function browsed(name: string, text: string): URL {
  const parsed = reached(name, text);
  if (parsed.protocol === "http:" && !LOOPBACK.has(parsed.hostname)) {
    throw new ConfigError(`${name} must be https, or http on this machine: ${parsed.href}`);
  }
  return parsed;
}

/** An address only this server reaches, which may be plain HTTP on a private network. */
function reached(name: string, text: string): URL {
  if (!URL.canParse(text)) throw new ConfigError(`${name} is not an address: ${text}`);
  const parsed = new URL(text);
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new ConfigError(`${name} is not an http or https address: ${text}`);
  }
  return parsed;
}

function port(env: Environment): number {
  const text = env.PORT?.trim();
  if (text === undefined || text === "") return DEFAULT_PORT;
  const value = Number(text);
  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    throw new ConfigError(`PORT is not a port: ${text}`);
  }
  return value;
}

/** The app's origin: the one it is told, or this machine's `localhost` at the port it listens on. */
function address(env: Environment, listens: number): URL {
  const text = env[ADDRESS]?.trim() || `http://localhost:${listens}`;
  return new URL(browsed(ADDRESS, text).origin);
}

/** The configuration `env` gives, or a `ConfigError` saying the first setting that is wrong. */
export function configOf(env: Environment): Config {
  const project = required(env, "AIKUORA_PROJECT");
  if (!UUID.test(project)) {
    throw new ConfigError(`AIKUORA_PROJECT is not a project's id: ${project}`);
  }
  const listens = port(env);
  return {
    address: address(env, listens),
    port: listens,
    host: env.HOST?.trim() || undefined,
    platform: reached("AIKUORA_PLATFORM", required(env, "AIKUORA_PLATFORM")).origin,
    project: project.toLowerCase(),
    issuer: browsed("AIKUORA_ISSUER", required(env, "AIKUORA_ISSUER")),
    clientId: required(env, "AIKUORA_CLIENT_ID"),
    clientSecret: required(env, "AIKUORA_CLIENT_SECRET"),
    appSecret: required(env, "AIKUORA_APP_SECRET"),
  };
}
