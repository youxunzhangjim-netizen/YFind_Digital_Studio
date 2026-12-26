# 產業月報

主站的 [半導體貿易](https://yfindstudio.com/research/semidiff-radar.html) 和 [研究登錄](https://yfindstudio.com/research/biotech-diff-radar.html) 各保留最近 24 個完整月份。離線使用時請保留整個 research 資料夾。網站使用公開統計快照，讀者的瀏覽器不需要金鑰。下方註明整理日期的歷史案例保留原貌。

## 讀圖

- 半導體先選美國或歐盟，再選製造設備（HS 848620）或積體電路（HS 8542）的進出口。流向圖列出前五大夥伴與其餘金額，線寬代表占比。點選地區可以接著看歷史趨勢。統計呈現申報地與交易夥伴，無法追查轉運路徑或最終買家。
- [美國出口](https://api.census.gov/data/timeseries/intltrade/exports/hs/variables.html)與[一般進口](https://api.census.gov/data/timeseries/intltrade/imports/hs/variables.html)採美元。國別加總必須與美國對全球的總額相符。
- [Eurostat Comext](https://ec.europa.eu/eurostat/web/user-guides/data-browser/api-data-access/api-getting-started/comext-database) 的 DS-045409 採歐元，使用 EU27_2020 對區外的金額。未公開或未細分的餘額保留在合計內，不推算個別國家。兩地統計涵蓋的交易可能重疊，請分開讀取。
- [ClinicalTrials.gov](https://clinicaltrials.gov/data-api/api) 依首次公開月份分組。各地按研究地點各計一次，同一筆跨國研究在歐盟與全球彙總中各只計一次。全球亦包括尚未列出地點的登錄。可以只看介入性研究。登錄數無法推估資金流量。
- 切換原始值或首月為 100 的指數，表格列出月增、年增與最近三個月相對前三個月的變化。基期為零或缺資料時留空。可下載 24 個月的 CSV。數據會隨官方修訂。內容僅供研究，無醫療或投資建議。

## 自動更新

主站 GitHub Actions 的 Refresh monthly research 排定每月 4、12、21、28 日台灣時間 11:17 查詢。實際執行時間依排隊狀況而定。在 Actions 按 Run workflow 可單獨重跑 eu、semi 或 bio。美國資料需要主站 repository secret CENSUS_API_KEY，另兩項無須金鑰。SEC 文件核對與 Gemini 的執行狀態對此流程沒有影響。

每個來源在暫存目錄擷取，檢查雜湊、月份連續性、查詢範圍與統計總額。生技資料另檢查每月筆數、重複登錄與查詢前後的來源版本。失敗時保留該來源上一份資料，其餘來源仍可更新。無數值或名稱修訂時不提交。成功的變更只提交 public/research 內對應的 history.js，由 Cloudflare Workers Builds 接收 main 更新。請分開確認 GitHub 執行摘要、Cloudflare 部署結果及正式站資料月份。

本機 Python 3.11 在虛擬環境可執行以下指令。最後一行可替換為 semi 或 bio。原始資料與金鑰不進版控。

```sh
python -m pip install --only-binary=:all: --require-hashes -r scripts/markets/requirements.txt
python -m unittest discover -s scripts/markets -v
python scripts/markets/update.py eu
```

若需要從受控研究庫重建初始快照，可另用 scripts/export_radar.py 的 --kind、--project 與 --root 參數。匯出前必須通過唯讀 MCP 品質檢查。月報排程只查官方公開統計，不使用私人研究庫、案例或企業評分。前端以 npm run build 重建，圖表由 src/research 產生。

## Company profiles · 企業研究頁

The directories cover 100 issuers per radar. The total includes archived filings. Only comparable, dated records enter change detection. The SEC log stays in USD. Profiles retain the configured reporting currency. Taiwan's monthly revenue, cumulative income statement and closing balance sheet have separate dates.

兩份名單各 100 家，包含歷史頁。名單家數、最新財報可用家數與臨床登錄配對家數分開計算。歷史頁保留 SEC 15-12G 文件連結，不列入近期異動及同業中位數。當期缺值時保留申報日期及原文連結，先前的金額只放在該財期下。

- Daily / 每日更新。 `scripts/markets/daily.py` reads SEC, TWSE, TPEx, ClinicalTrials.gov, FDA and EMA independently. The Taiwan statement inputs are t187ap06 and t187ap07 for general industries. Match by code, market, period and release date. Retain the previous verified section if a download fails. TWSE and TPEx URLs point to rolling exchange files.
- Reviewed / 定期覆核。 The Japanese, Korean and European snapshots have a separate review date. `scripts/markets/bio-inputs.2026-12.json` records verified entities, regulator IDs, European report pages and comparative figures in original currency units. To update, review dates, scopes, units and issuer identities anew. An interim statement and an SEC annual report can share one company page.
- Reproduction / 重建。 Run `python scripts/markets/bio_profiles.py reports/depth` on a machine with the reviewed input files. EDINET type 5 CSV ZIPs use the document ID. OpenDART files use STOCK-YEAR-CFS.json and STOCK-YEAR.period.json for consolidated statements and dates. SEC archived filings use subCIK.json and factsCIK.json with ten-digit CIK. Keep the input directory outside the public root. The public site builds from validated snapshots without credentials.
- Verification / 驗證。 Run `python -m unittest discover -s scripts/markets`, `node scripts/verify_all.mjs`, `node scripts/verify-profiles.mjs` and `node scripts/verify-research.mjs`. The profile check visits every directory entry in English on desktop and Traditional Chinese on mobile. Add `--live` to the browser checks for the deployed site and representative profiles.

## Revenue history / 歷期營收

Open Companies and choose a ticker. Use Revenue by period to switch between a quarter, an interim cumulative report and a full year. A missing amount is not zero. The count is the number of collected periods, not evidence of continuous quarterly coverage. A gap marks consecutive quarter ends more than 105 days apart. The selected comparison uses the same watchlist, market, reporting endpoint, duration, currency and accounting basis. A matching row is not an assertion of business similarity. Historical companies do not enter the comparison. Reference numbers are in millions of the displayed currency.

企業研究 → 公司 → 歷期營收。年增率為本期除以上年同期再減一，乘以 100。上年基期須唯一、正值、同口徑，兩個期末距離 350 到 380 天。報表修訂需另查原文。台灣以交易所千元金額換算，年初累計與前季累計相減只用同一市場、年度及相鄰兩季的留存資料。首次只有累計檔案時不拆算。申報日、交易所出表日及網站檢查日不同。歷期營收獨立於研究員覆核的存貨、現金及研發費用。

Daily SEC and Taiwan collection continues in daily.py. On Sunday UTC or manual dispatch the studio workflow also runs scripts/markets/period_feed.py. It scans the latest 14 days of EDINET document lists and checks the current and prior OpenDART years. These steps require EDINET_API_KEY and OPENDART_API_KEY respectively in the studio repository. Without a key the relevant source is skipped with a warning. Do not copy credentials between repositories without authorization. The European source is the XBRL International Open ESEF Filings Repository (filings.xbrl.org). Matching IFRS revenue is annual only. Roche remains on reviewed issuer reports. A network or validation failure retains previous records. Conflicting amounts are flagged for review. An empty run raises an error. Local snapshots do not verify a remote schedule.

### European annual reports / 歐洲年報

In the company refresh workflow, select **Run workflow** on main and check **Check just the European annual reports** to isolate the ten ESEF issuers. The local equivalent is `python scripts/markets/period_feed.py --region eu`. It writes the public snapshots. The summary distinguishes new downloads, revalidated cache entries, retained periods, reviewed PDF coverage and missing filings. An empty index means the server returned no filings. No current ESEF confirmations fails the European step.

The client checks each issuer's index every run. Network timeouts are 60 seconds per operation with up to three retries on transient failures. Update `EU_YEAR_END` for issuers with a non-December year-end. Only full-year facts are eligible. Keep `.cache/esef/` outside the public site. Packages are keyed by revision and each cached JSON is checked against its stored digest and re-parsed. The Wednesday run restores the cache between Sunday checks. The committed period history survives cache expiry.

在 GitHub 手動執行時勾選歐洲年報選項即可單獨複核十家公司。先看摘要的索引與下載欄，再看保留的歷史期別。空索引代表來源未列報表。公司官網 PDF 需人工核對，不能計入 ESEF 本次更新數。半導體公司詳見 `src/engine/regional.2026-12.json`，生技公司的年報補充見 `src/engine/europeAnnual.2026-12.json`。換期時需核對合併範圍、幣別、年度先後、原始列名、檔案摘要及 PDF 頁碼。年度增減只比較相同來源、幣別與口徑。
