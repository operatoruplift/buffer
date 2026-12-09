import type { ReactNode } from 'react';

export type FcColumn = { label: string; sub?: string; highlight?: boolean };
export type FcRow = { label: string; cells: ReactNode[] };

const cx = (...classes: (string | false | undefined)[]) => classes.filter(Boolean).join(' ');

/** A flat comparison table: one empty corner cell, titled columns with small subtitles, labelled rows. */
export function FcTable({ columns, rows, label }: { columns: FcColumn[]; rows: FcRow[]; label?: string }) {
  const width = `${Math.floor(84 / Math.max(1, columns.length))}%`;
  const cell = 'border border-[#e2e2d8] p-4 align-top dark:border-[#2e3139]';
  return (
    <div className="mt-10 overflow-x-auto">
      <table aria-label={label} className="w-full border-collapse text-left text-[13px] leading-relaxed">
        <thead>
          <tr>
            <th />
            {columns.map((column) => (
              <th
                key={column.label}
                style={{ width }}
                className={cx(cell, 'text-sm font-medium text-[#18251e] dark:text-[#e8edf7]', column.highlight && 'bg-[#315fe8]/8 dark:bg-[#315fe8]/15')}
              >
                {column.label}
                {column.sub && <div className="mt-0.5 text-[11px] font-normal text-[#5b6878]">{column.sub}</div>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row" className={cx(cell, 'whitespace-nowrap font-medium text-[#18251e] dark:text-[#e8edf7]')}>{row.label}</th>
              {row.cells.map((content, index) => (
                <td
                  key={index}
                  className={cx(cell, 'text-[#5b6878] dark:text-[#8ea1c0]', columns[index]?.highlight && 'bg-[#315fe8]/8 dark:bg-[#315fe8]/15')}
                >
                  {content}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
