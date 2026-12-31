import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";
import { onRequest } from "./_middleware.js";

const domain = "https://test.cloudflareaccess.com";
const aud = "test-audience";
const now = 1_700_000_000;
const applicationClaims = {
  type: "app",
  iss: domain,
  aud: [aud],
  exp: now + 60,
  iat: now - 60,
};

const encode = (value: object) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");

const sendAssertion = async (claims: Record<string, unknown>) => {
  const header = encode({ alg: "RS256", kid: "test-key" });
  const assertion = `${header}.${encode(claims)}.c2lnbmF0dXJl`;
  const data = {};
  const next = vi.fn(async () => new Response("Protected response"));
  const response = await onRequest({
    request: new Request("https://example.com/protected", {
      headers: { "Cf-Access-Jwt-Assertion": assertion },
    }),
    pluginArgs: { domain, aud },
    data,
    next,
    env: { ASSETS: { fetch } },
    params: {},
    functionPath: "/",
    waitUntil: vi.fn(),
    passThroughOnException: vi.fn(),
  });
  return { data, next, response };
};

describe("Cloudflare Access application token validation", () => {
  const verify = vi.fn();

  beforeEach(() => {
    vi.spyOn(Date, "now").mockReturnValue(now * 1000);
    verify.mockReset().mockResolvedValue(true);
    vi.stubGlobal("crypto", {
      subtle: { importKey: vi.fn().mockResolvedValue({}), verify },
    });
    vi.stubGlobal("fetch", async () =>
      Response.json({ keys: [{ kid: "test-key", kty: "RSA", alg: "RS256" }] }),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it.each([
    ["identity-based", { sub: "test-user", nbf: now }],
    ["service-token", { sub: "", common_name: "test-client.access" }],
    ["string audience", { sub: "test-user", aud }],
  ])("accepts a valid %s assertion", async (_name, claims) => {
    const payload = { ...applicationClaims, ...claims };
    const { data, next, response } = await sendAssertion(payload);
    expect(next).toHaveBeenCalledOnce();
    expect(response.status).toBe(200);
    expect(data).toMatchObject({ cloudflareAccess: { JWT: { payload } } });
  });

  it.each([
    ["metadata token type", { type: "meta" }],
    ["missing token type", { type: undefined }],
    ["unauthenticated status", { auth_status: "NONE" }],
    ["missing issuer", { iss: undefined }],
    ["wrong issuer", { iss: "https://other.cloudflareaccess.com" }],
    ["missing audience", { aud: undefined }],
    ["wrong audience", { aud: ["other-audience"] }],
    ["partial string audience match", { aud: `${aud}-other` }],
    ["malformed audience array", { aud: [aud, null] }],
    ["missing expiration", { exp: undefined }],
    ["nonnumeric expiration", { exp: String(now + 60) }],
    ["elapsed expiration", { exp: now }],
    ["future not-before time", { nbf: now + 1 }],
    ["nonnumeric not-before time", { nbf: null }],
  ])("redirects an assertion with %s", async (_name, claims) => {
    const { data, next, response } = await sendAssertion({
      ...applicationClaims,
      ...claims,
    });
    expect(response.status).toBe(302);
    expect(response.headers.get("Location")).toBe(
      `${domain}/cdn-cgi/access/login/example.com?kid=${aud}&redirect_url=%2Fprotected`,
    );
    expect(next).not.toHaveBeenCalled();
    expect(data).toEqual({});
  });

  it("redirects an otherwise valid assertion when signature verification fails", async () => {
    verify.mockResolvedValue(false);
    const { next, response } = await sendAssertion(applicationClaims);
    expect(response.status).toBe(302);
    expect(next).not.toHaveBeenCalled();
  });
});
