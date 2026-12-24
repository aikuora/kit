// The server's settings, checked as it starts: it never starts sending a browser, or a person's ID
// token, over plain HTTP beyond this machine, nor without its secrets at the provider and the
// platform.
import { describe, expect, it } from "vite-plus/test";

import { ConfigError, configOf } from "./config.ts";

function settings(changed: Record<string, string | undefined> = {}) {
  return {
    AIKUORA_PLATFORM: "https://aikuora.acme.example",
    AIKUORA_PROJECT: "0B0E7F4E-7C55-4C4E-9D55-6B1D2F0C9A01",
    AIKUORA_ISSUER: "https://accounts.acme.example",
    AIKUORA_CLIENT_ID: "notes-web",
    AIKUORA_CLIENT_SECRET: "the client secret",
    AIKUORA_APP_SECRET: "the app secret",
    ...changed,
  };
}

describe("the server's settings", () => {
  it("are read from the environment, the port and the address with defaults", () => {
    const config = configOf(settings());
    expect(config.platform).toBe("https://aikuora.acme.example");
    expect(config.project).toBe("0b0e7f4e-7c55-4c4e-9d55-6b1d2f0c9a01");
    expect(config.issuer.href).toBe("https://accounts.acme.example/");
    expect(config.clientId).toBe("notes-web");
    expect(config.clientSecret).toBe("the client secret");
    expect(config.appSecret).toBe("the app secret");
    expect(config.port).toBe(8080);
    expect(config.host).toBeUndefined();
    expect(configOf(settings({ HOST: "127.0.0.1" })).host).toBe("127.0.0.1");
    expect(config.address.origin).toBe("http://localhost:8080");
  });

  it("put the app at localhost and its port, unless told the address a browser reaches", () => {
    expect(configOf(settings({ PORT: "4100" })).address.origin).toBe("http://localhost:4100");
    const hosted = configOf(
      settings({ PORT: "4100", NOTES_ADDRESS: "https://notes.acme.example" }),
    );
    expect(hosted.port).toBe(4100);
    expect(hosted.address.origin).toBe("https://notes.acme.example");
  });

  it("take plain HTTP for a browser's addresses only on this machine", () => {
    const local = configOf(settings({ AIKUORA_ISSUER: "http://127.0.0.1:5556/dex" }));
    expect(local.issuer.href).toBe("http://127.0.0.1:5556/dex");
    for (const name of ["NOTES_ADDRESS", "AIKUORA_ISSUER"]) {
      const plain = settings({ [name]: "http://notes.acme.example" });
      expect(() => configOf(plain)).toThrow(ConfigError);
    }
  });

  it("take plain HTTP for the platform, which only the server reaches", () => {
    const config = configOf(settings({ AIKUORA_PLATFORM: "http://conductor:8080" }));
    expect(config.platform).toBe("http://conductor:8080");
  });

  it("refuse a setting missing or wrong, naming it", () => {
    const wrong: [string, string | undefined][] = [
      ["AIKUORA_CLIENT_ID", undefined],
      ["AIKUORA_CLIENT_SECRET", undefined],
      ["AIKUORA_APP_SECRET", " "],
      ["AIKUORA_PROJECT", "notes"],
      ["AIKUORA_PLATFORM", "ftp://aikuora.acme.example"],
      ["AIKUORA_ISSUER", "accounts"],
      ["PORT", "70000"],
      ["NOTES_ADDRESS", "notes.acme.example"],
    ];
    for (const [name, value] of wrong) {
      expect(() => configOf(settings({ [name]: value })), name).toThrow(name);
    }
  });
});
