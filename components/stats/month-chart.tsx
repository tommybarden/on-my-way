import {MonthCount} from "@/services/server/stats";
import BarChart from "./bar-chart";
import {monthName} from "./format";

export default function MonthChart({months}: { months: MonthCount[] }) {
    const current = months[months.length - 1];

    return (
        <BarChart
            title="Larm per månad"
            subtitle="Senaste 12 månaderna"
            columnName="Månad"
            bars={months.map((m) => ({
                key: `${m.year}-${m.month}`,
                axisLabel: monthName(m.month, "short").slice(0, 3),
                name: `${monthName(m.month, "long")} ${m.year}`,
                count: m.count,
                labelled: m === current, // the month so far, next to the busiest one
            }))}
        />
    );
}
