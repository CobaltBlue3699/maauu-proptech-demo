'use client';

import { useState } from 'react';

const TOOL_LABEL: Record<string, string> = {
  getTransactionPrices: '🏷️ 查詢實價登錄',
  getDemographics: '👥 查詢人口結構',
  getNearbyAmenities: '📍 查詢周邊機能',
};

const STATE_LABEL: Record<string, { text: string; cls: string }> = {
  'input-streaming': { text: '準備呼叫…', cls: 'bg-amber-100 text-amber-700' },
  'input-available': { text: '呼叫中…', cls: 'bg-amber-100 text-amber-700' },
  'output-available': { text: '已取得資料', cls: 'bg-emerald-100 text-emerald-700' },
  'output-error': { text: '錯誤', cls: 'bg-red-100 text-red-700' },
};

export type ToolPart = {
  type: string; // tool-<name>
  toolCallId?: string;
  state?: string;
  input?: unknown;
  output?: unknown;
  errorText?: string;
};

export default function ToolTrace({ part }: { part: ToolPart }) {
  const [open, setOpen] = useState(false);
  const toolName = part.type.replace(/^tool-/, '');
  const label = TOOL_LABEL[toolName] ?? `🔧 ${toolName}`;
  const state = STATE_LABEL[part.state ?? ''] ?? { text: part.state ?? '', cls: 'bg-neutral-100 text-neutral-600' };
  const done = part.state === 'output-available' || part.state === 'output-error';

  return (
    <div className="my-2 rounded-lg border border-neutral-200 bg-neutral-50 text-sm">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left"
      >
        <span className="flex items-center gap-2 font-medium text-neutral-800">
          <span>{label}</span>
          <span className={`rounded-full px-2 py-0.5 text-xs ${state.cls}`}>{state.text}</span>
        </span>
        <span className="text-xs text-neutral-400">{open ? '收合 ▲' : '展開 ▼'}</span>
      </button>

      {open && (
        <div className="space-y-2 border-t border-neutral-200 px-3 py-2">
          <div>
            <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-neutral-400">參數 (input)</div>
            <pre className="overflow-x-auto rounded bg-neutral-900 p-2 text-xs leading-relaxed text-neutral-100">
              {JSON.stringify(part.input ?? {}, null, 2)}
            </pre>
          </div>
          {done && (
            <div>
              <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-neutral-400">
                {part.state === 'output-error' ? '錯誤 (error)' : '回傳 (output)'}
              </div>
              <pre className="max-h-64 overflow-auto rounded bg-neutral-900 p-2 text-xs leading-relaxed text-neutral-100">
                {part.state === 'output-error'
                  ? part.errorText
                  : JSON.stringify(part.output ?? {}, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
