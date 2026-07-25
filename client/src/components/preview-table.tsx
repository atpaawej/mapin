'use client';

import { useMemo } from 'react';

interface PreviewTableProps {
  rows: Record<string, string>[];
  onConfirm: () => void;
  onBack: () => void;
}

export function PreviewTable({ rows, onConfirm, onBack }: PreviewTableProps) {
  const headers = useMemo(() => {
    if (rows.length === 0) return [];
    return Object.keys(rows[0]);
  }, [rows]);

  return (
    <div className="flex flex-col gap-6 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Preview Data</h2>
          <p className="text-sm text-gray-500 mt-1">
            {rows.length} row{rows.length !== 1 ? 's' : ''} detected
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={onBack}
            className="rounded-full border border-gray-300 bg-white px-5 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
          >
            Back
          </button>
          <button
            onClick={onConfirm}
            className="rounded-full bg-[var(--coral)] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[var(--coral-light)]"
          >
            Confirm Import
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-[8px] border border-gray-200 bg-white">
        <div className="overflow-x-auto overflow-y-auto max-h-[70vh]" style={{ position: 'relative' }}>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="sticky top-0 z-10 bg-gray-50">
                <th className="sticky left-0 z-20 bg-gray-50 border-b border-r border-gray-200 px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 min-w-[40px]">
                  #
                </th>
                {headers.map((header) => (
                  <th
                    key={header}
                    className="border-b border-gray-200 px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 whitespace-nowrap"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIdx) => (
                <tr
                  key={rowIdx}
                  className="border-b border-gray-100 last:border-b-0 hover:bg-gray-50/50"
                >
                  <td className="sticky left-0 z-10 bg-white border-r border-gray-100 px-3 py-2 text-xs text-gray-400 font-mono">
                    {rowIdx + 1}
                  </td>
                  {headers.map((header) => (
                    <td
                      key={header}
                      className="border-b border-gray-100 px-3 py-2 text-gray-700 whitespace-nowrap max-w-[250px] truncate"
                      title={row[header]}
                    >
                      {row[header] || (
                        <span className="text-gray-300 italic">empty</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
