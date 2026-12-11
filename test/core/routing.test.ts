import { describe, expect, it } from "vitest";
import { classifyPath } from "../../src/core/routing.ts";
import type { HostConfig } from "../../src/core/types.ts";

const probeHost: HostConfig = {
  enabled: true,
  mode: "probe",
  neverChallenge: { exact: ["/robots.txt"], prefixes: [] },
  probePatterns: ["/wp-admin*", "/*.php"],
  allow: { exact: ["/"], prefixes: ["/mobile/"] },
  allowExtensions: [],
  pow: { baseBits: 18, ttlHours: 24, binding: "network", httpStatus: 403 },
  branding: { brandColor: "#f7931a", logoUrl: "", title: "", text: "" },
};

const allowHost: HostConfig = {
  ...probeHost,
  mode: "allowlist",
  allow: {
    exact: ["/"],
    prefixes: ["/assets/", "/mobile/"],
  },
  allowExtensions: [".png"],
};

describe("classifyPath probe mode", () => {
  it("passes normal paths", () => {
    expect(classifyPath(probeHost, "/")).toBe("pass");
    expect(classifyPath(probeHost, "/mobile/x.png")).toBe("pass");
  });

  it("gates probe paths", () => {
    expect(classifyPath(probeHost, "/wp-admin")).toBe("gate");
    expect(classifyPath(probeHost, "/xmlrpc.php")).toBe("gate");
  });

  it("neverChallenge wins", () => {
    expect(classifyPath(probeHost, "/robots.txt")).toBe("pass");
  });

  it("passes bitcap assets", () => {
    expect(classifyPath(probeHost, "/.bitcap/bitcap_wor.js")).toBe("pass");
  });
});

describe("classifyPath allowlist mode", () => {
  it("passes allow list", () => {
    expect(classifyPath(allowHost, "/")).toBe("pass");
    expect(classifyPath(allowHost, "/assets/index.js")).toBe("pass");
  });

  it("passes allowExtensions", () => {
    expect(classifyPath(allowHost, "/evil.png")).toBe("pass");
  });

  it("gates unknown paths", () => {
    expect(classifyPath(allowHost, "/wp-admin")).toBe("gate");
  });
});

const midnightHost: HostConfig = {
  enabled: true,
  mode: "allowlist",
  neverChallenge: { exact: ["/robots.txt"], prefixes: [] },
  probePatterns: [],
  allow: {
    exact: ["/", "/oi", "/site.webmanifest"],
    prefixes: ["/assets/", "/mobile/", "/coinbase-api", "/binance-fapi", "/.well-known/"],
  },
  allowExtensions: [".png"],
  pow: { baseBits: 22, ttlHours: 0.25, binding: "network", httpStatus: 403 },
  branding: { brandColor: "#f7931a", logoUrl: "/mobile/app_icon.png", title: "", text: "" },
};

describe("classifyPath bitcoinmidnight.com", () => {
  it("passes app shell and data", () => {
    expect(classifyPath(midnightHost, "/")).toBe("pass");
    expect(classifyPath(midnightHost, "/oi")).toBe("pass");
    expect(classifyPath(midnightHost, "/assets/index-abc123.js")).toBe("pass");
    expect(classifyPath(midnightHost, "/mobile/vv_splash.png")).toBe("pass");
    expect(classifyPath(midnightHost, "/coinbase-api/products/BTC-USD/ticker")).toBe("pass");
    expect(classifyPath(midnightHost, "/binance-fapi/fapi/v1/klines")).toBe("pass");
  });

  it("passes root public images via allowExtensions", () => {
    expect(classifyPath(midnightHost, "/Off_Puck.png")).toBe("pass");
  });

  it("gates probe paths", () => {
    expect(classifyPath(midnightHost, "/wp-admin")).toBe("gate");
    expect(classifyPath(midnightHost, "/.env")).toBe("gate");
  });

  it("passes well-known verifier paths", () => {
    expect(classifyPath(midnightHost, "/.well-known/glama.json")).toBe("pass");
    expect(classifyPath(midnightHost, "/.well-known/security.txt")).toBe("pass");
  });
});