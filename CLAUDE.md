@AGENTS.md

# maaūu 房產分析助理 — Demo 專案

## 這個專案是什麼 / 為什麼存在

面試用 demo。應徵 **maaūu（細細生活網路科技）的「資深全端 / AI Agent 工程師 / Tech Lead」**，2026-06-02 中午與創辦人面試（約 30 分鐘）。

maaūu 是 PropTech 房地產平台（台灣新建案 + 日本置產媒合/租賃），現有平台已運作近 3 年，正要**朝原生型 AI 平台演進**。JD 反覆強調的稀缺能力是 **AI Agentic Workflow / tool calling / function calling / RAG**。

這個 demo 的唯一目的：用最短時間證明「我能做出會自己呼叫工具、組合資料、做出房產判斷的 agent」。
**核心賣點是畫面左側的 tool-call trace**——展示 agentic workflow，而不只是聊天。不是要做完整產品。

maaūu 正式技術棧：Next.js / React / TS / Tailwind、Node.js / NestJS、MySQL、Redis、GCP（Cloud Run / Cloud SQL / Cloud Storage / Memorystore）、Docker、CI/CD。本 demo 刻意對齊（除了用 Next.js API route 取代 NestJS、SQLite 取代 MySQL 以求輕量）。

## 範圍邊界（不要過度擴張）

- 資料是**靜態快照**、非即時官方數據；只涵蓋 **三峽 / 北投 / 淡水** 3 區。
- 故意用 **SQLite（取代 Cloud SQL）** 與 **Leaflet + OpenStreetMap（取代 Google Maps，免金鑰免費）**——理由是 demo 階段成本該花在驗證 agent 決策，不是基礎設施。查詢介面不變，正式版換連線即可。
- 無使用者帳號、無對話持久化、tool calling 尚無 retry/fallback。這些是「正式版才做」，面試時主動講為誠實邊界即可，**不要在 demo 加進來**。

## 指令

```bash
pnpm dev      # 本地開發 http://localhost:3000（需先在 .env.local 填 Gemini 金鑰）
pnpm build    # production build（會跑型別檢查）
pnpm exec tsc --noEmit   # 只跑型別檢查（快）
```

需要 `GOOGLE_GENERATIVE_AI_API_KEY`（從 https://aistudio.google.com/apikey 申請，免費免綁卡），放在 `.env.local`。

## 架構

```
lib/seed-data.ts        3 區的價格 / 人口年齡 / 機能(+lat,lng) 示範資料
lib/db.ts               in-memory better-sqlite3：建表 + seed + resolveDistrict()，globalThis 單例避免熱重載重複建表
lib/tools.ts            3 個 AI tool，用「參數化 SQL」查 db
app/api/chat/route.ts   streamText + google('gemini-2.0-flash') + stepCountIs(6) 多步驟 loop
app/page.tsx            'use client'：useChat 雙欄（聊天+trace / 地圖）
components/ToolTrace.tsx  把每次 tool 呼叫的 input/output/state 攤開
components/DistrictMap.tsx 'use client'：Leaflet，依機能類別上色（divIcon 避免破圖）
```

資料流：使用者問句 → Gemini 自行決定呼叫 `getTransactionPrices` / `getDemographics` / `getNearbyAmenities` → tool 查 SQLite → model 拿到結果後綜合判斷。`page.tsx` 監看訊息中最後一次 `getNearbyAmenities` 的 output，抽出 center+amenities 餵給地圖。

## 本專案踩過的雷（Next 16 + AI SDK v6，與舊版/訓練資料不同，務必遵守）

- **AI SDK v6 是 v6 不是 v4**。`tool()` 用 **`inputSchema`** 不是 `parameters`。
- `convertToModelMessages()` **回傳 Promise**，必須 `await`（否則 streamText 型別錯）。
- tool 的 UIMessage part：`type` 為 `` `tool-${toolName}` ``，`state` ∈ `input-streaming` / `input-available` / `output-available` / `output-error`，欄位有 `input` / `output` / `errorText` / `toolCallId`。
- 前端用 `useChat`（來自 **`@ai-sdk/react`**）+ `DefaultChatTransport`（來自 `ai`）。無 `input`/`handleInputChange`：自己管 input state，用 **`sendMessage({ text })`** 送出。訊息內容在 `message.parts`，不是 `message.content`。
- 多步驟 agent loop 用 **`stopWhen: stepCountIs(n)`**。
- route handler 必須 `export const runtime = 'nodejs'`——**better-sqlite3 是原生模組，不能跑 Edge runtime**。
- App Router **底線開頭的資料夾（`_foo`）是私有資料夾、會被排除路由**（不要用來放 API route）。
- `next/dynamic` 的 **`ssr: false` 只能在 Client Component 裡用**（Leaflet 需要 window，故 DistrictMap 走動態載入）。
- Next 16 自帶 `node_modules/next/dist/docs/`，遇到 Next 行為不確定先查那裡（見 AGENTS.md）。
