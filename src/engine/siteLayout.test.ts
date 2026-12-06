import { describe, it, expect } from "vitest";
import initial from "../config/siteLayout.json";
import { parseSiteLayout, isLocalEditorHost, isWebp } from "./siteLayout";
import { pick4, pickStudioLang } from "./studioTypes";
import { calculateProjectQuote } from "./quoteEstimator";
const fixture = () => structuredClone(initial);
describe("Local visual editor boundaries", () => {
  it("round-trips required sections, changes their order and accepts optional stories", () => {
    const data = parseSiteLayout(fixture());
    data.content.reverse();
    data.content.push({
      type: "Story",
      props: {
        id: "story-test",
        heading: "作品",
        body: "內容",
        image: "/media/123abc.webp",
        alt: "作品截圖",
        imageSide: "right",
        imageFit: "contain",
        background: "white",
        padding: 32,
      },
    });
    expect(parseSiteLayout(JSON.parse(JSON.stringify(data)))).toEqual(data);
    expect(parseSiteLayout({ ...data, zones: {} }).zones).toEqual({});
    expect(() =>
      parseSiteLayout({ ...data, zones: { unexpected: [] } }),
    ).toThrow();
  });
  it("rejects missing core sections and duplicate block IDs", () => {
    const missing = fixture();
    missing.content[0].props.section = "products";
    expect(() => parseSiteLayout(missing)).toThrow();
    const duplicate = fixture();
    duplicate.content[1].props.id = duplicate.content[0].props.id;
    expect(() => parseSiteLayout(duplicate)).toThrow();
  });
  it("rejects script props, nonfinite sizes and oversized inputs", () => {
    expect(() =>
      parseSiteLayout({ ...fixture(), script: "alert(1)" }),
    ).toThrow();
    const bad = fixture();
    bad.root.props.width = Infinity;
    expect(() => parseSiteLayout(bad)).toThrow();
    const huge = fixture();
    huge.content[0].props.heading = "a".repeat(161);
    expect(() => parseSiteLayout(huge)).toThrow();
  });
  it("rejects remote and traversing image paths and requires accessible descriptions", () => {
    const data = parseSiteLayout(fixture());
    const story = {
      type: "Story" as const,
      props: {
        id: "story-test",
        heading: "",
        body: "",
        image: "/media/abc.webp",
        alt: "image",
        imageSide: "top" as const,
        imageFit: "contain" as const,
        background: "paper" as const,
        padding: 0,
      },
    };
    for (const image of [
      "https://example.com/a.webp",
      "/media/../../.env",
      "data:image/svg+xml,test",
      "/media/a.svg",
    ])
      expect(() =>
        parseSiteLayout({
          ...data,
          content: [
            ...data.content,
            { ...story, props: { ...story.props, image } },
          ],
        }),
      ).toThrow();
    expect(() =>
      parseSiteLayout({
        ...data,
        content: [
          ...data.content,
          { ...story, props: { ...story.props, alt: "" } },
        ],
      }),
    ).toThrow();
  });
  it("accepts only explicit loopback hosts and bounded WebP payloads", () => {
    expect(isLocalEditorHost("127.0.0.1:5176")).toBe(true);
    expect(isLocalEditorHost("localhost")).toBe(true);
    for (const host of [
      "localhost.evil.com",
      "0.0.0.0",
      "127.0.0.1.evil",
      "evil.com:5176",
      "[::]",
    ])
      expect(isLocalEditorHost(host)).toBe(false);
    expect(isWebp(new TextEncoder().encode("RIFF1234WEBPVP8 test"))).toBe(true);
    expect(isWebp(new TextEncoder().encode("<svg>not an image</svg>"))).toBe(
      false,
    );
    expect(isWebp(new Uint8Array(4000001))).toBe(false);
  });
  it("retains language fallback and rejects malformed quote inputs", () => {
    const copy = { zh: "中", en: "EN", fr: "FR", ja: "JA" };
    expect(pickStudioLang("ja", copy)).toBe("JA");
    expect(pick4("fr", "中", "EN", "FR", "JA")).toBe("FR");
    expect(() =>
      calculateProjectQuote({ serviceType: "unknown" } as never),
    ).toThrow();
  });
});
