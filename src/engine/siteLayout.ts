import { z } from "zod";
const id = z.string().regex(/^[A-Za-z0-9_-]{1,100}$/);
const image = z.string().regex(/^(|\/media\/[a-f0-9-]+\.webp)$/);
export const SectionName = z.enum([
  "intro",
  "products",
  "services",
  "policies",
  "contact",
]);
export const SectionProps = z
  .object({
    id,
    section: SectionName,
    heading: z.string().max(160),
    body: z.string().max(2000),
    padding: z.number().int().min(0).max(96),
  })
  .strict();
export const StoryProps = z
  .object({
    id,
    heading: z.string().max(160),
    body: z.string().max(2000),
    image,
    alt: z.string().max(200),
    imageSide: z.enum(["left", "right", "top"]),
    imageFit: z.enum(["cover", "contain"]),
    background: z.enum(["paper", "white", "tint"]),
    padding: z.number().int().min(0).max(96),
  })
  .strict();
export const RootProps = z
  .object({
    title: z.string().max(120),
    width: z.number().int().min(720).max(1440),
    gap: z.number().int().min(8).max(120),
    headingFont: z.enum(["serif", "sans"]),
  })
  .strict();
export const SiteLayoutSchema = z
  .object({
    zones: z.object({}).strict().optional(),
    root: z.object({ props: RootProps }).strict(),
    content: z
      .array(
        z.discriminatedUnion("type", [
          z
            .object({ type: z.literal("Section"), props: SectionProps })
            .strict(),
          z.object({ type: z.literal("Story"), props: StoryProps }).strict(),
        ]),
      )
      .min(5)
      .max(40),
  })
  .strict()
  .superRefine((value, ctx) => {
    const ids = value.content.map((block) => block.props.id);
    if (new Set(ids).size !== ids.length)
      ctx.addIssue({ code: "custom", message: "區塊 ID 不得重複" });
    for (const section of SectionName.options) {
      const count = value.content.filter(
        (block) => block.type === "Section" && block.props.section === section,
      ).length;
      if (count !== 1)
        ctx.addIssue({
          code: "custom",
          message: "請保留且只保留一個 " + section + " 核心區塊",
        });
    }
    for (const block of value.content)
      if (
        block.type === "Story" &&
        block.props.image &&
        !block.props.alt.trim()
      )
        ctx.addIssue({ code: "custom", message: "請為圖片填寫替代文字" });
  });
export type SiteLayout = z.infer<typeof SiteLayoutSchema>;
export type StudioSections = z.infer<typeof SectionName>;
export type StudioBlocks = {
  Section: Omit<z.infer<typeof SectionProps>, "id">;
  Story: Omit<z.infer<typeof StoryProps>, "id">;
};
export type StudioRoot = z.infer<typeof RootProps>;
export function parseSiteLayout(raw: unknown): SiteLayout {
  return SiteLayoutSchema.parse(raw);
}
export function isLocalEditorHost(host: string): boolean {
  return /^(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(host);
}
export function isWebp(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 16 &&
    bytes.length <= 4000000 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  );
}
