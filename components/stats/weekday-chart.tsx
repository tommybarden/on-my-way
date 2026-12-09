import BarChart from "./bar-chart";
import {weekdayName} from "./format";

// counts: 7 numbers, Monday first
export default function WeekdayChart({counts}: { counts: number[] }) {
    return (
        <BarChart
            title="Larm per veckodag"
            subtitle="Senaste 12 månaderna"
            columnName="Veckodag"
            bars={counts.map((count, weekday) => ({
                key: String(weekday),
                axisLabel: weekdayName(weekday, "short"),
                name: weekdayName(weekday, "long"),
                count,
            }))}
        />
    );
}
