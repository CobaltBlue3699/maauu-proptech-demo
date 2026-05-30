# maaūu · 房產分析助理（Demo）

一個會「自己呼叫工具查資料、再做綜合判斷」的房產分析 AI agent。
使用者問「我想在三峽買房自住，預算 1500 萬，適合嗎？」，agent 會：

1. 呼叫 `getTransactionPrices` 查實價登錄
2. 呼叫 `getDemographics` 查人口/年齡結構
3. 呼叫 `getNearbyAmenities` 查周邊機能（並在地圖上標示）
4. 綜合以上資料，給出「適合/普通/需注意」的判斷與風險提醒

整個 **tool-calling 過程會即時顯示在畫面左側**（這是 demo 的重點：展示 agentic workflow，而不只是聊天）。

## 技術棧（刻意對齊 maaūu 職缺）

| 層 | 用什麼 | 對應正式環境 |
|---|---|---|
| 前端 / 後端 | Next.js 16（App Router）+ TypeScript + Tailwind | 同 |
| AI | Vercel AI SDK v6 + Gemini（`gemini-2.0-flash`）｜tool/function calling + 多步驟 loop | LLM 抽象一層，正式可換 Claude |
| 資料層 | better-sqlite3（in-memory）+ 參數化 SQL 查詢 | 換連線即為 Cloud SQL (MySQL) |
| 地圖 | Leaflet + OpenStreetMap（免金鑰、免費） | 可換 Google Maps |

> 為什麼 demo 用 SQLite / OSM 而非 Cloud SQL / Google Maps？
> Demo 階段的成本應該花在驗證「agent 能不能做對決策」，基礎設施留到正式版。資料層的查詢介面不變，換 DB 不影響 tool 邏輯。

## 本地啟動（免費）

```bash
# 1. 取得 Gemini API key（免費、免綁卡）：https://aistudio.google.com/apikey
cp .env.example .env.local
#    把金鑰填進 .env.local 的 GOOGLE_GENERATIVE_AI_API_KEY

# 2. 安裝與啟動
pnpm install
pnpm dev
# 開 http://localhost:3000
```

## 程式結構

```
lib/
  seed-data.ts   # 三峽 / 北投 / 淡水 的示範資料（價格、人口、機能 + 座標）
  db.ts          # in-memory SQLite，建表 + seed + 查詢 helper
  tools.ts       # 3 個 AI tool（用參數化 SQL 查 DB）
app/
  api/chat/route.ts  # streamText + Gemini + stepCountIs（多步驟 agent loop）
  page.tsx           # 聊天 UI + tool trace + 地圖（雙欄）
components/
  ToolTrace.tsx   # 把每次 tool 呼叫的 input/output 攤開顯示
  DistrictMap.tsx # Leaflet 地圖，依機能類別上色標點
```

## 已知限制（demo 範圍）

- 資料是靜態快照、非即時官方數據；只涵蓋 3 個行政區。
- tool calling 尚未做 retry / fallback；無使用者帳號與對話持久化。
- 正式版會接：內政部實價登錄、戶政司人口統計、OSM/Places，並排程匯入 Cloud SQL。
