# 又尋數位工作室 · YFind Digital Studio

工作室主網站，位於 `selfprojects/YFind_Digital_Studio`；八款產品原始碼仍位於 `personal_sideproject/Monetize`。作品集另列 Topological Board Game（網頁／Steam），共九款；它與 Topomosaic 是不同作品。主站使用 Cloudflare 免費網址，日後可綁定自有網域。

## 開啟本機視覺編輯器

1. 雙擊本資料夾的 `Open-Editor.cmd`，或在 PowerShell 執行：

```powershell
cd C:\Users\jim90\Desktop\selfprojects\YFind_Digital_Studio
npm.cmd run edit
```

2. 瀏覽器會開啟 `http://127.0.0.1:5176/?edit=1`。第一次在另一台電腦使用時，先執行 `npm.cmd ci`。
3. 點選畫布中的區塊，在右側改標題、首頁／聯絡內文或上下留白。空白欄位沿用原有六語文案；自訂文字會在所有語言使用相同內容。產品詳述、報價規則與條款仍由程式中的設定管理。
4. 拖動區塊調整順序；由左側拖入「圖文／作品展示」可新增作品照片、截圖及介紹。五個核心區塊（介紹、產品、服務、條款、聯絡）各保留一個；新增的圖文區塊可自由增刪。
5. 點選新圖文區塊 →「選擇圖片」。支援 PNG、JPEG、WebP，8 MB 內，處理前尺寸上限 4,000 萬像素。圖片會縮至最長邊 2,400px，轉為 WebP 並去除原始 EXIF 資料。填寫替代文字後，選擇左圖右文、右圖左文或上圖下文，以及完整顯示／裁切。
6. 點選 Page 可調整整頁寬度、區塊間距與標題字型。上方裝置按鈕提供手機、平板、桌機預覽。
7. 點「儲存到本機」，再按「開啟網站預覽」檢查。重新開啟仍保留設定。離開未儲存頁面時瀏覽器會提醒。
8. 使用「下載版面備份」保存 JSON；圖片需一併備份 `public/media/`。還原版面會取代目前版面，圖片檔必須仍存在。保留整個專案資料夾是最完整的備份方式。
9. 使用完在終端機按 `Ctrl+C` 關閉編輯器。

此編輯器提供區塊拖拉與響應式圖文排版。細部元件、產品算法與任意像素級 CSS 調整仍在原始碼維護。主站標頭與頁尾保留一致品牌格式。

## 哪些作品有網站

| 作品 | 狀態 |
| --- | --- |
| DeedMetric | https://twproptax.youxunzhangjim.workers.dev/ |
| FiscAtlas | https://twfinmap.youxunzhangjim.workers.dev/ |
| PubFigure & ClusterCraft | https://pubfigure.youxunzhangjim.workers.dev/ |
| FirstPrinciples Tech | https://firstprinciples-tech.youxunzhangjim.workers.dev/ |
| LeverLab | 作品展示，尚未設定公開網址 |
| Topological Board Game | [網頁版](https://topoboardgame.vercel.app/) · [Steam](https://store.steampowered.com/app/4894560/Topological_Board_Game/)（免費遊玩） |
| PartnerPets | 桌面作品，尚未提供公開網站或下載連結 |
| TopoMosaic | 作品展示，尚未設定公開網址 |
| Olfactier | https://flavorlab.youxunzhangjim.workers.dev/ （Free 公開版，升級方案鎖定、暫不收款） |

作品介紹及聯絡設定在 `src/config/studioConfig.ts`。FiscAtlas、DeedMetric 與 Olfactier 預設使用可訪問的 Workers 網址，可分別用 `VITE_URL_TAXDESK`、`VITE_URL_PROPLEDGER` 與 `VITE_URL_OLFACTIER` 指定其他已上線的網域。PubFigure、FirstPrinciples 已設定公開網址；網址更新或 LeverLab 上線時可用該檔記載的 `VITE_URL_*` 指定實際網址；PartnerPets、TopoMosaic 可在其 catalog 項目填入實際 `liveUrl` 並設 `status: 'live'`。不要把尚未存在的網址先填入。網站會自動計算實際上線數。

## 儲存與安全

- 版面：`src/config/siteLayout.json`；圖片：`public/media/`。不需要雲端 CMS 或帳號。
- 編輯伺服器只綁定 `127.0.0.1`。寫入需要當次隨機憑證，拒絕跨來源請求；所有 JSON、大小及路徑都會驗證。
- 正式 `dist` 不含 Puck 編輯器或寫入 API。公開網站加上 `?edit=1` 不會取得編輯能力。
- 網頁選用圖片在日後部署時是公開素材。請勿將客戶證件、未遮蔽的個資或商業機密用作主站展示照片。編輯器不會同步 twproptax 的本機證件檔。
- 不接受 SVG、HTML 或任意路徑檔案上傳。刪除圖文區塊不會自動刪除原圖，避免破壞其他區塊或備份引用。
- 開發伺服器不可用公開 tunnel 或 `--host 0.0.0.0` 對外提供；公開部署只使用 `dist`。

## 先使用 Cloudflare 免費網址，之後綁定 .com

主站網址：https://yfind-digital-studio.youxunzhangjim.workers.dev/

原始碼：https://github.com/youxunzhangjim-netizen/YFind_Digital_Studio

1. 主站可先使用 Cloudflare 提供的 HTTPS 網址，不必先買網域。本機部署執行 `npm.cmd run build`，再執行 `npx.cmd wrangler deploy`；只部署 `dist`，不公開本機編輯器。
2. 若希望 GitHub 推送後自動更新，在 Cloudflare 的主站 Worker → Settings → Builds 連接上述 repository。Production branch：`main`；Build command：`npm run build`；Deploy command：`npx wrangler deploy`；Root：`/`。本機 CLI 部署不會自動建立 GitHub Builds 連線。
3. 日後購買自己的 `.com`，將 DNS 託管至 Cloudflare，再到主站 Worker 的 Domains／Domains & Routes 加入 Custom Domain。無須搬移網站或重新開發；也可另外加入 `www`。
4. 確認新網域與 HTTPS 正常後，更新 `index.html` 的 canonical、`public/sitemap.xml` 及 `public/robots.txt`，再重新部署。需要轉址時另設定舊網址轉往新網址。
5. 產品仍可保留各自現有網址；日後將 `tax.你的網域.com`、`property.你的網域.com` 綁定對應 Worker，再更新主站連結。產品登入、回呼、CORS 及瀏覽器本機資料需另外處理，主站換網址不會搬移產品資料。

## 綠界送審聯絡資訊

使用者於 2026-12-06 確認綠界驗證通過的 Email 為 `youxunzhangjim@gmail.com`。主站聯絡區、交易須知與頁尾均以文字及 mailto 連結顯示，無須登入。

- 提供綠界的販售網址可填主站網址；直接檢查聯絡資訊可開 `/#policies` 或 `/#contact`。
- `src/config/studioConfig.ts` 的 `contactEmail` 統一管理此信箱。若設定 `VITE_STUDIO_EMAIL`，務必維持與綠界已驗證資料一致；不必為了購買網域而更換 Gmail。
- 主站仍未啟用軟體線上購買；客製服務另外確認書面報價。顯示 Email 與公開部署不代表綠界審核或正式金流設定已完成。
- 綠界要求中文販售介面及新台幣商品計價，主站預設繁中、客製報價以 NT$ 顯示；審核結果仍由綠界確認。
- 日後切換 .com，記得同步更新送交綠界的販售網址。

官方資料：[綠界準備資料](https://support.ecpay.com.tw/4862/)、[Cloudflare workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)、[Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)。

## 綠界正式啟用

程式整合已在 `Monetize/DeedMetric`（中央付款 Worker）及 `Monetize/FiscAtlas` 完成；仍需你在 Cloudflare 設 D1 與正式商店 Secrets 才能收款。完整步驟與限制見 [ECPAY_SETUP.md](../personal_sideproject/Monetize/DeedMetric/ECPAY_SETUP.md)。不要將 HashKey、HashIV 或密鑰寫到主站或任何 `VITE_*` 環境變數。

## 維護與驗證

```powershell
npm.cmd run verify
```

會執行 TypeScript、單元測試、正式建置、工作區 anti-slop／安全檢查，並確認正式程式不含編輯 API。結果位於 `reports/verification-summary.json`。

另在開著 `npm.cmd run dev` 的終端機之外執行：

```powershell
npx.cmd playwright install chromium
npm.cmd run test:browser
```

瀏覽器測試會暫時改版面、上傳合成圖片，最後還原；請勿與人工編輯同時進行。它驗證拖拉、文字、圖片解碼、保存、四個公開網站與 Steam 連結、手機寬度及跨來源寫入拒絕。報告與截圖只在本機 `reports/`。

## 本機開啟方式

- 雙擊 `Open-Website.cmd` 開啟即時預覽，保留終端機視窗。
- 雙擊 `Open-Editor.cmd` 編輯文字、區塊與圖片。兩者共用 5176；已開啟時直接前往 http://127.0.0.1:5176/ 或 /?edit=1，不需再開一個伺服器。
- `Studio.html` 是最近一次建置的獨立預覽，無須伺服器；雙擊 `index.html` 會導向它。修改後 `npm run build` 更新此預覽。
- 本機修改後需重新建置並部署，才會更新 Cloudflare 公開站。

## 語言切換（2026-11-30）

主站提供繁體中文、簡體中文、English、Français、Español、日本語。網址沒有指定語言時一律預設繁中；點頂部語言按鈕會更新 `?lang=`，重新整理保留該網址語言。可直接開 `Studio.html?lang=es` 或在本機網站使用 `/?lang=fr`。

產品介紹、搜尋、服務、報價明細、聯絡與條款支援新語言；法文及西文詢價單會使用相應語言，使用者自行填寫的備註保持原文。簡中顯示透過內嵌 OpenCC 在本機轉換，西班牙文文案在 `src/locales/es.json`，不使用外部翻譯 API。公司正式名稱與產品名稱保留品牌原文。

視覺編輯器中的自訂標題、內文與新增圖文仍是使用者原稿，不會自動翻譯；核心區塊的文字留空時採用上述六語內建內容。要新增或修改產品翻譯，可維護 `src/config/studioConfig.ts`、`src/locales/es.json` 與 `src/engine/studioTypes.ts`。

新增語言驗證：`node scripts/localization-browser-check.mjs`，涵蓋 1440／390 寬度、繁中預設、簡中／法文／西文切換、搜尋、詢價信原文保留，以及可直接開啟的 `Studio.html`。本機與正式站使用相同語言切換規則。

## Topological Board Game 與未來網域（2026-12-01）

現用網址可繼續保留，主站只加入口，沒有搬移遊戲或修改 Vercel 專案。官方網站與 Steam 顯示的功能為作品介紹依據；本機 `personal_sideproject/TopologicalBoardGame` 目前是空資料夾，不能當作已取得或審核遊戲原始碼。

買好網域後，可在 Vercel 專案 Settings → Domains 加入 `play.你的網域.com`，再到 Cloudflare DNS 填入 Vercel 為該專案提供的 CNAME，確認 DNS 與 HTTPS 成功後更新主站及 Steam 連結。無須為使用子網域遷移託管平台。網域變更會分開瀏覽器本機儲存、Cookie 與登入來源；切換前需規劃匯出／匯入並更新登入允許來源與回呼網址。

Vercel Hobby 只允許個人非商業用途；若網站用於工作室商業推廣或營利，應依實際用途確認 Pro 或其他合適託管方案，免費遊戲不自動等於符合 Hobby 條款。

官方文件：[綁定網域](https://vercel.com/docs/domains/working-with-domains/add-a-domain)、[Hobby 用途限制](https://vercel.com/docs/plans/hobby)。
