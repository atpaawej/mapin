'use client';

import type { ImportResult } from '@/app/types';

interface ResultsTableProps {
  result: ImportResult;
  onReset: () => void;
}

export function ResultsTable({ result, onReset }: ResultsTableProps) {
  const { imported, skipped, summary } = result;

  return (
    <div className="flex flex-col gap-6 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Import Complete</h2>
          <p className="text-sm text-gray-500 mt-1">
            Results from processing your CSV
          </p>
        </div>
        <button
          onClick={onReset}
          className="rounded-full border border-gray-300 bg-white px-5 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
        >
          Import Another File
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-[8px] border border-gray-200 bg-white p-4">
          <div className="text-2xl font-bold text-gray-900">{summary.total}</div>
          <div className="text-xs text-gray-500 mt-1">Total Records</div>
        </div>
        <div className="rounded-[8px] border border-green-200 bg-green-50 p-4">
          <div className="text-2xl font-bold text-[var(--green-dark)]">
            {summary.imported}
          </div>
          <div className="text-xs text-green-700 mt-1">Imported</div>
        </div>
        <div className="rounded-[8px] border border-red-200 bg-red-50 p-4">
          <div className="text-2xl font-bold text-red-600">
            {summary.skipped}
          </div>
          <div className="text-xs text-red-700 mt-1">Skipped</div>
        </div>
      </div>

      {/* Imported Records */}
      {imported.length > 0 && (
        <div>
          <h3 className="text-base font-semibold mb-3">
            Imported Records ({imported.length})
          </h3>
          <div className="overflow-hidden rounded-[8px] border border-gray-200 bg-white">
            <div className="overflow-x-auto max-h-[50vh] overflow-y-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="sticky top-0 z-10 bg-gray-50">
                    <th className="border-b border-gray-200 px-2.5 py-2 text-left font-semibold text-gray-500">
                      Name
                    </th>
                    <th className="border-b border-gray-200 px-2.5 py-2 text-left font-semibold text-gray-500">
                      Email
                    </th>
                    <th className="border-b border-gray-200 px-2.5 py-2 text-left font-semibold text-gray-500">
                      Mobile
                    </th>
                    <th className="border-b border-gray-200 px-2.5 py-2 text-left font-semibold text-gray-500">
                      City
                    </th>
                    <th className="border-b border-gray-200 px-2.5 py-2 text-left font-semibold text-gray-500">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {imported.map((record, i) => (
                    <tr
                      key={i}
                      className="border-b border-gray-100 last:border-b-0 hover:bg-gray-50/50"
                    >
                      <td className="px-2.5 py-2 text-gray-700 whitespace-nowrap">
                        {record.first_name} {record.last_name}
                      </td>
                      <td className="px-2.5 py-2 text-gray-700 whitespace-nowrap">
                        {record.email}
                      </td>
                      <td className="px-2.5 py-2 text-gray-700 whitespace-nowrap">
                        {record.mobile}
                      </td>
                      <td className="px-2.5 py-2 text-gray-700 whitespace-nowrap">
                        {record.city}
                      </td>
                      <td className="px-2.5 py-2 whitespace-nowrap">
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                          {record.crm_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Skipped Records */}
      {skipped.length > 0 && (
        <div>
          <h3 className="text-base font-semibold mb-3">
            Skipped Records ({skipped.length})
          </h3>
          <div className="flex flex-col gap-2">
            {skipped.map((record, i) => (
              <div
                key={i}
                className="rounded-[8px] border border-red-200 bg-red-50 p-3"
              >
                <div className="text-sm font-medium text-red-800">
                  Row {record.row}
                </div>
                <div className="text-xs text-red-600 mt-0.5">
                  {record.reason}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
