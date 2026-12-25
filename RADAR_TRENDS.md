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
