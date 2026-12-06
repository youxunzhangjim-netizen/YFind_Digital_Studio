import { useMemo, useEffect, useState, type ReactNode } from "react";
import { Puck, type Config, type Data } from "@puckeditor/core";
import "@puckeditor/core/puck.css";
import {
  CanvasRoot,
  SectionBlock,
  StoryBlock,
} from "../components/StudioCanvas";
import {
  parseSiteLayout,
  type SiteLayout,
  type StudioSections,
  type StudioBlocks,
  type StudioRoot,
} from "../engine/siteLayout";
import { saveLayout, uploadImage } from "./localEditorApi";
function fingerprint(data: unknown) {
  return JSON.stringify(data, (_key, value: unknown) =>
    value && typeof value === "object" && !Array.isArray(value)
      ? Object.fromEntries(
          Object.entries(value).sort(([a], [b]) => a.localeCompare(b)),
        )
      : value,
  );
}
function ImageField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {value && (
        <img
          src={value}
          alt="選取的圖片預覽"
          style={{ width: "100%", maxHeight: 160, objectFit: "contain" }}
        />
      )}
      <input
        aria-label="選擇圖片"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        disabled={busy}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setBusy(true);
          setMessage("正在處理…");
          void uploadImage(file)
            .then((path) => {
              onChange(path);
              setMessage("圖片已存入本機，請填替代文字後儲存版面。");
            })
            .catch((error) =>
              setMessage(error instanceof Error ? error.message : "上傳失敗"),
            )
            .finally(() => setBusy(false));
        }}
      />
      {value && (
        <button type="button" onClick={() => onChange("")}>
          移除此區塊圖片
        </button>
      )}
      <small>
        {message ||
          "PNG／JPEG／WebP，8 MB 內。自動縮圖並移除 EXIF metadata。圖片只加入本機專案，尚未公開。"}
      </small>
    </div>
  );
}
const sectionOptions = [
  { label: "首頁介紹", value: "intro" },
  { label: "作品與產品", value: "products" },
  { label: "服務與報價", value: "services" },
  { label: "條款與隱私", value: "policies" },
  { label: "聯絡工作室", value: "contact" },
];
function configFor(
  sections: Record<StudioSections, ReactNode>,
): Config<StudioBlocks, StudioRoot> {
  return {
    root: {
      fields: {
        title: { type: "text", label: "頁面名稱" },
        width: {
          type: "number",
          label: "內容最大寬度",
          min: 720,
          max: 1440,
          step: 40,
        },
        gap: { type: "number", label: "區塊間距", min: 8, max: 120, step: 4 },
        headingFont: {
          type: "select",
          label: "標題字型",
          options: [
            { label: "襯線", value: "serif" },
            { label: "無襯線", value: "sans" },
          ],
        },
      },
      render: ({ children, ...settings }) => (
        <CanvasRoot settings={settings}>{children}</CanvasRoot>
      ),
    },
    components: {
      Section: {
        label: "核心區塊",
        fields: {
          section: {
            type: "select",
            label: "區塊內容",
            options: sectionOptions,
          },
          heading: { type: "text", label: "自訂標題（留白保留原文）" },
          body: { type: "textarea", label: "首頁／聯絡內文（留白保留原文）" },
          padding: {
            type: "number",
            label: "上下留白",
            min: 0,
            max: 96,
            step: 4,
          },
        },
        defaultProps: { section: "intro", heading: "", body: "", padding: 0 },
        render: (props) => <SectionBlock {...props} sections={sections} />,
      },
      Story: {
        label: "圖文／作品展示",
        fields: {
          heading: { type: "text", label: "標題" },
          body: { type: "textarea", label: "內文" },
          image: {
            type: "custom",
            label: "圖片",
            render: (props) => (
              <ImageField value={props.value} onChange={props.onChange} />
            ),
          },
          alt: { type: "text", label: "圖片替代文字" },
          imageSide: {
            type: "select",
            label: "圖片位置",
            options: [
              { label: "左圖右文", value: "left" },
              { label: "右圖左文", value: "right" },
              { label: "上圖下文", value: "top" },
            ],
          },
          imageFit: {
            type: "select",
            label: "圖片顯示",
            options: [
              { label: "完整顯示", value: "contain" },
              { label: "填滿裁切", value: "cover" },
            ],
          },
          background: {
            type: "select",
            label: "背景",
            options: [
              { label: "白色", value: "white" },
              { label: "米白", value: "paper" },
              { label: "淺灰", value: "tint" },
            ],
          },
          padding: { type: "number", label: "內距", min: 0, max: 96, step: 4 },
        },
        defaultProps: {
          heading: "新增作品或工作室故事",
          body: "在右側修改這段文字，加入你自己的作品說明。",
          image: "",
          alt: "",
          imageSide: "left",
          imageFit: "contain",
          background: "white",
          padding: 32,
        },
        render: (props) => <StoryBlock {...props} />,
      },
    },
  };
}
export default function StudioEditor({
  initial,
  sections,
}: {
  initial: SiteLayout;
  sections: Record<StudioSections, ReactNode>;
}) {
  const config = useMemo(() => configFor(sections), [sections]);
  const [message, setMessage] = useState(
      "拖拉區塊、點選後在右側調整。儲存只更新本機檔案，不會發布網站。",
    ),
    [current, setCurrent] = useState<Data<StudioBlocks, StudioRoot>>(initial);
  const [saved, setSaved] = useState(fingerprint(initial));
  const dirty = fingerprint(current) !== saved;
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const save = async (data: Data<StudioBlocks, StudioRoot>) => {
    try {
      const valid = parseSiteLayout(data);
      await saveLayout(valid);
      setSaved(fingerprint(valid));
      setMessage(
        "已儲存到 src/config/siteLayout.json。本機預覽已更新，公開網站需另外建置部署。",
      );
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "儲存失敗");
      return false;
    }
  };
  return (
    <div className="studio-editor">
      <div className="studio-editor-notice">
        <strong>YFind 本機版面編輯器{dirty ? " · 尚未儲存" : ""}</strong>
        <a href="/" target="_blank" rel="noreferrer">
          開啟網站預覽
        </a>
        <button
          type="button"
          onClick={() => {
            const blob = new Blob([JSON.stringify(current, null, 2)], {
                type: "application/json",
              }),
              url = URL.createObjectURL(blob),
              a = document.createElement("a");
            a.href = url;
            a.download = "yfind-layout-backup.json";
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}
        >
          下載版面備份
        </button>
        <label>
          還原版面
          <input
            type="file"
            accept=".json"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              if (file.size > 1000000) {
                setMessage("版面檔上限 1 MB");
                return;
              }
              void file
                .text()
                .then((text) => save(parseSiteLayout(JSON.parse(text))))
                .then((saved) => {
                  if (saved) location.reload();
                })
                .catch((error) =>
                  setMessage(
                    error instanceof Error ? error.message : "無法還原",
                  ),
                );
            }}
          />
        </label>
        <p role="status">{message}</p>
      </div>
      <Puck
        overrides={{
          headerActions: () => (
            <button
              className="studio-save-button"
              type="button"
              onClick={() => void save(current)}
            >
              儲存到本機
            </button>
          ),
        }}
        config={config}
        data={initial}
        onChange={setCurrent}
        onPublish={(data) => void save(data)}
        headerTitle="又尋數位工作室"
        headerPath="本機草稿"
        viewports={[
          { width: 390, height: "auto", label: "手機" },
          { width: 768, height: "auto", label: "平板" },
          { width: 1280, height: "auto", label: "桌機" },
        ]}
      />
    </div>
  );
}
