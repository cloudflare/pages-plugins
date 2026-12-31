import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vite-plus/test";
import { onRequestGet } from "./_middleware.js";

vi.mock("@cloudflare/pages-plugin-vercel-og/api", () => ({
  ImageResponse: vi.fn(),
}));

let appended: string;

class HTMLRewriterStub {
  on(
    _selector: string,
    { element }: { element: (el: { append: (html: string) => void }) => void },
  ) {
    element({
      append: (html) => {
        appended += html;
      },
    });
    return this;
  }

  transform(response: Response) {
    return response;
  }
}

const injectTags = async (options?: { height?: number; width?: number }) => {
  await onRequestGet({
    request: new Request("https://example.com/post"),
    pluginArgs: {
      imagePathSuffix: "/image.png",
      component: () => null,
      autoInject: { openGraph: true },
      options,
    },
    data: {},
    next: async () =>
      new Response("<head></head>", {
        headers: { "Content-Type": "text/html" },
      }),
    env: { ASSETS: { fetch } },
    params: {},
    functionPath: "/",
    waitUntil: vi.fn(),
    passThroughOnException: vi.fn(),
  });
  return appended;
};

describe("Open Graph image size tags", () => {
  beforeEach(() => {
    appended = "";
    vi.stubGlobal("HTMLRewriter", HTMLRewriterStub);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uses the size from the options", async () => {
    const html = await injectTags({ height: 400, width: 800 });

    expect(html).toContain('property="og:image:height" content="400"');
    expect(html).toContain('property="og:image:width" content="800"');
  });

  it("falls back to the default size", async () => {
    const html = await injectTags();

    expect(html).toContain('property="og:image:height" content="630"');
    expect(html).toContain('property="og:image:width" content="1200"');
  });
});
