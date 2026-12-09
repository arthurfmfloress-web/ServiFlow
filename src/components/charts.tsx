import { brl, monthLabel } from "@/lib/format";

function labelFor(key: string): string {
  const [year, month] = key.split("-").map(Number);
  return monthLabel(year, month - 1);
}

export function BarChart({
  data,
  format = "count",
}: {
  data: Array<{ key: string; value: number }>;
  format?: "count" | "money";
}) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div className="flex h-44 items-end gap-2 sm:gap-4">
      {data.map((item) => {
        const height = Math.max(4, Math.round((item.value / max) * 100));
        return (
          <div key={item.key} className="flex flex-1 flex-col items-center gap-2">
            <span className="text-[0.7rem] font-medium text-muted">
              {format === "money"
                ? item.value > 0
                  ? brl(item.value).replace("R$", "").trim()
                  : "0"
                : item.value}
            </span>
            <div className="flex w-full flex-1 items-end">
              <div
                className="w-full rounded-t-lg bg-brand/85 transition-all"
                style={{ height: `${height}%` }}
                title={`${item.key}: ${format === "money" ? brl(item.value) : item.value}`}
              />
            </div>
            <span className="text-[0.7rem] capitalize text-muted">{labelFor(item.key)}</span>
          </div>
        );
      })}
    </div>
  );
}

export function DualBarChart({
  data,
}: {
  data: Array<{ key: string; income: number; expense: number }>;
}) {
  const max = Math.max(...data.flatMap((d) => [d.income, d.expense]), 1);
  return (
    <div>
      <div className="flex h-40 items-end gap-2 sm:gap-4">
        {data.map((item) => (
          <div key={item.key} className="flex flex-1 flex-col items-center gap-1.5">
            <div className="flex h-full w-full items-end justify-center gap-1">
              <div
                className="w-1/2 rounded-t bg-brand"
                style={{ height: `${Math.max(2, (item.income / max) * 100)}%` }}
                title={`Receitas ${brl(item.income)}`}
              />
              <div
                className="w-1/2 rounded-t bg-ink/20"
                style={{ height: `${Math.max(2, (item.expense / max) * 100)}%` }}
                title={`Despesas ${brl(item.expense)}`}
              />
            </div>
            <span className="text-[0.7rem] capitalize text-muted">{labelFor(item.key)}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-4 text-[0.7rem] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-brand" /> Receitas
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-ink/20" /> Despesas
        </span>
      </div>
    </div>
  );
}
