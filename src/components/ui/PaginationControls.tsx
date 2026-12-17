import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";

import { PAGE_SIZE_OPTIONS, type Pagination } from "../../types/pagination";

interface PaginationControlsProps {
  pagination: Pagination;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  /** Nombre de los elementos ya traducido ("incidentes"). */
  itemLabel?: string;
  disabled?: boolean;
}

// Números de página a mostrar: la primera, la última y las cercanas a la
// actual; el resto se reemplaza por "…".
function visiblePages(current: number, total: number): Array<number | "gap"> {
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);

  const result: Array<number | "gap"> = [];

  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) {
      result.push("gap");
    }

    result.push(page);
  });

  return result;
}

export default function PaginationControls({
  pagination,
  onPageChange,
  onLimitChange,
  itemLabel,
  disabled = false,
}: PaginationControlsProps) {
  const { t } = useTranslation();
  const items = itemLabel ?? t("pagination.items.results");
  const { page, limit, totalItems, totalPages } = pagination;

  const first = totalItems === 0 ? 0 : (page - 1) * limit + 1;
  const last = Math.min(page * limit, totalItems);

  const buttonClass =
    "inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3 text-sm text-slate-500">
        <span>
          {totalItems === 0
            ? t("pagination.none", { items })
            : t("pagination.showing", { first, last, total: totalItems, items })}
        </span>

        <select
          value={limit}
          disabled={disabled}
          onChange={(event) => onLimitChange(Number(event.target.value))}
          aria-label={t("pagination.perPageLabel")}
          className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        >
          {PAGE_SIZE_OPTIONS.map((size) => (
            <option key={size} value={size}>
              {t("pagination.perPage", { size })}
            </option>
          ))}
        </select>
      </div>

      {totalPages > 1 && (
        <nav aria-label={t("pagination.label")} className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={disabled || !pagination.hasPreviousPage}
            aria-label={t("pagination.previous")}
            className={`${buttonClass} border-slate-200 text-slate-600 hover:bg-slate-50`}
          >
            <ChevronLeft size={16} />
          </button>

          {visiblePages(page, totalPages).map((item, index) =>
            item === "gap" ? (
              <span key={`gap-${index}`} className="px-1 text-sm text-slate-400">
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => onPageChange(item)}
                disabled={disabled || item === page}
                aria-current={item === page ? "page" : undefined}
                className={`${buttonClass} ${
                  item === page
                    ? "border-blue-600 bg-blue-600 text-white disabled:opacity-100"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {item}
              </button>
            ),
          )}

          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={disabled || !pagination.hasNextPage}
            aria-label={t("pagination.next")}
            className={`${buttonClass} border-slate-200 text-slate-600 hover:bg-slate-50`}
          >
            <ChevronRight size={16} />
          </button>
        </nav>
      )}
    </div>
  );
}
