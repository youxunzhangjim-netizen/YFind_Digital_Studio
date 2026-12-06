import { createContext, useContext, useEffect, type ReactNode } from "react";
import type {
  SiteLayout,
  StudioBlocks,
  StudioSections,
  StudioRoot,
} from "../engine/siteLayout";
const SectionCopy = createContext({ heading: "", body: "" });
export function EditableSectionText({
  field,
  children,
}: {
  field: "heading" | "body";
  children: ReactNode;
}) {
  const copy = useContext(SectionCopy);
  return <>{copy[field] || children}</>;
}
export function CanvasRoot({
  settings,
  children,
}: {
  settings: StudioRoot;
  children: ReactNode;
}) {
  useEffect(() => {
    document.title = settings.title;
  }, [settings.title]);
  return (
    <div
      className={"studio-canvas studio-headings-" + settings.headingFont}
      style={{ maxWidth: settings.width, gap: settings.gap }}
    >
      {children}
    </div>
  );
}
export function SectionBlock({
  section,
  padding,
  heading,
  body,
  sections,
}: StudioBlocks["Section"] & { sections: Record<StudioSections, ReactNode> }) {
  return (
    <SectionCopy.Provider value={{ heading, body }}>
      <div style={{ paddingTop: padding, paddingBottom: padding }}>
        {sections[section]}
      </div>
    </SectionCopy.Provider>
  );
}
export function StoryBlock(props: StudioBlocks["Story"]) {
  return (
    <section
      className={"studio-story studio-story-" + props.imageSide}
      style={{
        padding: props.padding,
        background:
          props.background === "white"
            ? "var(--studio-surface)"
            : props.background === "tint"
              ? "#222B24"
              : "#111714",
      }}
    >
      {props.image && (
        <img
          src={props.image}
          alt={props.alt}
          loading="lazy"
          style={{ objectFit: props.imageFit }}
        />
      )}
      <div>
        <h2 className="font-studio-serif">{props.heading}</h2>
        <p>{props.body}</p>
      </div>
    </section>
  );
}
export function StudioCanvas({
  data,
  sections,
}: {
  data: SiteLayout;
  sections: Record<StudioSections, ReactNode>;
}) {
  return (
    <CanvasRoot settings={data.root.props}>
      {data.content.map((block) =>
        block.type === "Section" ? (
          <SectionBlock
            key={block.props.id}
            {...block.props}
            sections={sections}
          />
        ) : (
          <StoryBlock key={block.props.id} {...block.props} />
        ),
      )}
    </CanvasRoot>
  );
}
