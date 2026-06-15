interface DonutSlice {
  label: string;
  amount: number;
  color: string;
}

export function DonutChart({ slices }: { slices: DonutSlice[] }) {
  const total = slices.reduce((sum, slice) => sum + slice.amount, 0);
  let offset = 25;
  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 42 42" className="donut-chart" role="img" aria-label="Category spending donut chart">
        <circle className="donut-bg" cx="21" cy="21" r="15.915" />
        {total > 0
          ? slices.map((slice) => {
              const dash = (slice.amount / total) * 100;
              const strokeDasharray = `${dash} ${100 - dash}`;
              const element = (
                <circle
                  key={slice.label}
                  cx="21"
                  cy="21"
                  r="15.915"
                  fill="transparent"
                  stroke={slice.color}
                  strokeWidth="4.8"
                  strokeDasharray={strokeDasharray}
                  strokeDashoffset={offset}
                />
              );
              offset -= dash;
              return element;
            })
          : null}
      </svg>
      <div className="donut-center">
        <strong>{total > 0 ? "100%" : "0%"}</strong>
        <span>mapped</span>
      </div>
    </div>
  );
}
