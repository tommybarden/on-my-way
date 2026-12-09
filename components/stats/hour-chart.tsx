import BarChart from "./bar-chart";

// counts: 24 numbers, hour 0 first (the station's local time)
export default function HourChart({counts}: { counts: number[] }) {
    const hour = (h: number) => String(h).padStart(2, "0");

    return (
        <BarChart
            title="Larm per timme"
            subtitle="Senaste 12 månaderna"
            columnName="Timme"
            bars={counts.map((count, h) => ({
                key: String(h),
                axisLabel: h % 3 === 0 ? hour(h) : "", // every third hour, so the labels fit
                name: `Kl. ${hour(h)}–${hour((h + 1) % 24)}`,
                count,
            }))}
        />
    );
}
