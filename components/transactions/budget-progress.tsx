type Props = {
  spent: number;
  limit: number;
  currency?: string;
};

export function BudgetProgress({ spent, limit, currency = "SAR" }: Props) {
  const pct = Math.min((spent / limit) * 100, 100);
  const barColor =
    pct >= 100 ? "bg-destructive" : pct >= 80 ? "bg-warning" : "bg-primary";

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>
          {spent.toLocaleString("en-GB", { style: "currency", currency })}
          {" "}<span className="text-muted-foreground/60">of {limit.toLocaleString("en-GB", { style: "currency", currency })}</span>
        </span>
        <span className={pct >= 80 ? "text-warning" : ""}>{Math.round(pct)}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
        <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
