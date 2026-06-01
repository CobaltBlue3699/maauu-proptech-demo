'use client';

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import ToolTrace, { type ToolPart } from '@/components/ToolTrace';
import type { MapData } from '@/components/DistrictMap';

/** 把 AI 回覆的 markdown 渲染成排版乾淨的內容（用 Tailwind class 指定樣式，不依賴 typography plugin） */
function Markdown({ children }: { children: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        p: (props) => <p className="mb-2 leading-relaxed last:mb-0" {...props} />,
        ul: (props) => <ul className="mb-2 list-disc space-y-1 pl-5 last:mb-0" {...props} />,
        ol: (props) => <ol className="mb-2 list-decimal space-y-1 pl-5 last:mb-0" {...props} />,
        li: (props) => <li className="leading-relaxed" {...props} />,
        strong: (props) => <strong className="font-semibold text-neutral-900" {...props} />,
        h1: (props) => <h3 className="mb-1 mt-3 text-base font-bold first:mt-0" {...props} />,
        h2: (props) => <h3 className="mb-1 mt-3 text-base font-bold first:mt-0" {...props} />,
        h3: (props) => <h3 className="mb-1 mt-3 text-sm font-bold first:mt-0" {...props} />,
        code: (props) => <code className="rounded bg-neutral-200 px-1 py-0.5 text-xs" {...props} />,
        a: (props) => <a className="text-teal-700 underline" target="_blank" rel="noreferrer" {...props} />,
      }}
    >
      {children}
    </ReactMarkdown>
  );
}

const DistrictMap = dynamic(() => import('@/components/DistrictMap'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center rounded-xl border border-neutral-200 text-neutral-400">
      載入地圖中…
    </div>
  ),
});

const EXAMPLES = [
  '我想在三峽買房自住，預算 1500 萬，這區適合嗎？',
  '北投適合退休養老嗎？人口跟生活機能如何？',
  '幫我比較淡水跟三峽，哪個比較適合年輕首購族？',
];

function isToolPart(p: { type: string }): p is ToolPart {
  return p.type.startsWith('tool-');
}

export default function Home() {
  const [input, setInput] = useState('');
  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({ api: '/api/chat' }),
  });

  const busy = status === 'submitted' || status === 'streaming';

  // 從最後一次 getNearbyAmenities 的結果抽出地圖資料
  const mapData = useMemo<MapData | null>(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const parts = messages[i].parts ?? [];
      for (let j = parts.length - 1; j >= 0; j--) {
        const p = parts[j] as ToolPart;
        if (
          p.type === 'tool-getNearbyAmenities' &&
          p.state === 'output-available' &&
          p.output &&
          typeof p.output === 'object'
        ) {
          const out = p.output as {
            found?: boolean;
            district?: string;
            center?: { lat: number; lng: number };
            amenities?: { name: string; category: string; lat: number; lng: number }[];
          };
          if (out.found && out.center && out.amenities) {
            return {
              center: out.center,
              districtName: out.district ?? '',
              markers: out.amenities.map((a) => ({
                name: a.name,
                category: a.category,
                lat: a.lat,
                lng: a.lng,
              })),
            };
          }
        }
      }
    }
    return null;
  }, [messages]);

  function submit(text: string) {
    const t = text.trim();
    if (!t || busy) return;
    sendMessage({ text: t });
    setInput('');
  }

  return (
    <main className="mx-auto flex h-screen max-w-7xl flex-col gap-3 p-4">
      <header className="flex items-baseline justify-between">
        <h1 className="text-xl font-bold text-neutral-900">
          maaūu · 房產分析助理 <span className="text-sm font-normal text-neutral-400">demo</span>
        </h1>
        <span className="text-xs text-neutral-400">Next.js · Vercel AI SDK · Gemini · 三峽 / 北投 / 淡水</span>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-2">
        {/* 左：聊天 + tool trace */}
        <section className="flex min-h-0 flex-col rounded-xl border border-neutral-200 bg-white">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
            {messages.length === 0 && (
              <div className="space-y-3 text-sm text-neutral-500">
                <p>問問看某個行政區適不適合你買房，AI 會即時呼叫工具查實價、人口與機能來分析：</p>
                <div className="flex flex-col gap-2">
                  {EXAMPLES.map((ex) => (
                    <button
                      key={ex}
                      onClick={() => submit(ex)}
                      className="rounded-lg border border-neutral-200 px-3 py-2 text-left text-neutral-700 transition hover:border-teal-400 hover:bg-teal-50"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m) => (
              <div key={m.id} className={m.role === 'user' ? 'text-right' : 'text-left'}>
                <div
                  className={`inline-block max-w-full rounded-2xl px-4 py-2 text-sm ${
                    m.role === 'user'
                      ? 'whitespace-pre-wrap bg-teal-600 text-white'
                      : 'bg-neutral-100 text-neutral-900'
                  }`}
                >
                  {(m.parts ?? []).map((part, idx) => {
                    if (part.type === 'text') {
                      return m.role === 'assistant' ? (
                        <Markdown key={idx}>{part.text}</Markdown>
                      ) : (
                        <span key={idx}>{part.text}</span>
                      );
                    }
                    if (isToolPart(part)) {
                      return <ToolTrace key={idx} part={part as ToolPart} />;
                    }
                    return null;
                  })}
                </div>
              </div>
            ))}

            {busy && <div className="text-xs text-neutral-400">分析中…</div>}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(input);
            }}
            className="flex gap-2 border-t border-neutral-200 p-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="例如：三峽適合自住嗎？"
              className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-teal-700 disabled:opacity-40"
            >
              送出
            </button>
          </form>
        </section>

        {/* 右：地圖 */}
        <section className="flex min-h-0 flex-col gap-2">
          <div className="min-h-0 flex-1">
            <DistrictMap data={mapData} />
          </div>
          <div className="flex flex-wrap gap-3 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-600">
            {[
              ['交通', '#2563eb'],
              ['教育', '#7c3aed'],
              ['醫療', '#dc2626'],
              ['購物', '#d97706'],
              ['公園綠地', '#16a34a'],
            ].map(([label, color]) => (
              <span key={label} className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded-full" style={{ background: color }} />
                {label}
              </span>
            ))}
            <span className="ml-auto text-neutral-400">地圖 © OpenStreetMap</span>
          </div>
        </section>
      </div>
    </main>
  );
}
