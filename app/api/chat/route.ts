import { google } from '@ai-sdk/google';
import { streamText, convertToModelMessages, stepCountIs, type UIMessage } from 'ai';
import { tools } from '@/lib/tools';
import { listDistrictNames } from '@/lib/db';

// 用 Node runtime（better-sqlite3 是原生模組，不能跑在 Edge）
export const runtime = 'nodejs';
export const maxDuration = 30;

// 模型可用環境變數覆寫，預設 gemini-2.5-flash-lite（免費額度最大）
const MODEL = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash-lite';

const SYSTEM = `你是 maaūu 房產分析助理，協助使用者判斷某個行政區是否適合他購屋。

工作方式：
- 你「不可以」憑記憶回答房價、人口或機能數字，必須呼叫工具取得真實資料後再回答。
- 一次分析通常需要組合多個工具：getTransactionPrices（價格）、getDemographics（人口/年齡）、getNearbyAmenities（生活機能）。
- 取得資料後，請依使用者的需求（自住/投資/養老/養小孩/預算）做「綜合判斷」，而不是只複述數字。
- 用繁體中文、條理清楚地回答。先給結論（適合/普通/需注意），再用資料佐證，最後點出 1–2 個風險或注意事項。
- 若使用者沒給預算或目的，可在分析後反問一句以便更精準。
- **最重要：呼叫工具、拿到資料後，你「必須」緊接著輸出一段給使用者看的文字總結（結論＋佐證＋風險），絕對不可以只呼叫完工具就結束回合。每一次回應的最後，一定要有文字內容。**

目前示範資料涵蓋的行政區：${listDistrictNames().join('、')}。若使用者問其他區，請誠實說明 demo 資料尚未涵蓋。`;

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    model: google(MODEL),
    system: SYSTEM,
    messages: await convertToModelMessages(messages),
    tools,
    // 允許 model 在一次回合內多次呼叫工具再總結（agentic loop）
    // 給 8 步 buffer：模型可能把機能拆成多類分開查，留空間讓它查完還能做最終總結
    stopWhen: stepCountIs(8),
    // 遇到暫時性錯誤（如 429 頻率超限）自動重試，指數退避約 2s→4s→8s
    maxRetries: 4,
  });

  return result.toUIMessageStreamResponse();
}
