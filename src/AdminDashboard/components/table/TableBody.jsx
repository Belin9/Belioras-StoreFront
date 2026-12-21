/* Admin Dashboard: TableBody */
import { flexRender } from "@tanstack/react-table";

import { cn } from "../../../utils/cn";

export default function TableBody({ table, columns, loading, skeletonRows, enableSelection, onRowClick }) {
  if (loading) {
    return (
      <tbody>
        {Array.from({ length: skeletonRows }).map((_, i) => (
          <tr key={i} className="border-b border-umber-50/60" aria-hidden="true">
            {enableSelection && <td className="px-4 py-4" />}
            {columns.map((column, c) => (
              <td key={column.id ?? column.accessorKey ?? c} className="px-4 py-4 xl:px-6">
                <div className="skeleton h-3 w-24" />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    );
  }

  return (
    <tbody>
      {table.getRowModel().rows.map((row) => (
        <tr
          key={row.id}
          onClick={() => onRowClick?.(row.original)}
          className={cn(
            "border-b border-umber-50/60 transition-colors last:border-b-0 hover:bg-brown-50/40",
            onRowClick && "cursor-pointer",
            row.getIsSelected() && "bg-gold-500/[0.06]",
          )}
        >
          {enableSelection && (
            <td className="px-4 py-4" data-select onClick={(e) => e.stopPropagation()}>
              <input
                type="checkbox"
                checked={row.getIsSelected()}
                disabled={!row.getCanSelect()}
                onChange={row.getToggleSelectedHandler()}
                aria-label={`Select ${row.original.name ?? row.id}`}
                className="size-3.5 accent-espresso"
              />
            </td>
          )}

          {row.getVisibleCells().map((cell, i) => (
            <td
              key={cell.id}
              // On a phone each row is a card: the first cell leads it and the
              // rest carry their column's name (see .dash-cards in index.css).
              data-primary={i === 0 ? "" : undefined}
              data-label={i > 0 && typeof cell.column.columnDef.header === "string" ? cell.column.columnDef.header : undefined}
              className={cn(
                "px-4 py-4 text-[13px] text-espresso xl:px-6",
                cell.column.columnDef.meta?.align === "right" && "text-right",
              )}
            >
              {flexRender(cell.column.columnDef.cell, cell.getContext())}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  );
}
