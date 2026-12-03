import { getAlarmStats, MonthCount, TypeShare } from "@/services/server/stats";

// One series, so one color: the app's red accent, checked for contrast on both themes
const BAR_COLOR = "#e5484d";
// Neutral grey for the "Övrigt" remainder, readable on both themes
const OTHER_COLOR = "#8b8d98";

const monthName = (month: number, style: "short" | "long") =>
    new Intl.DateTimeFormat("sv-SE", { month: style, timeZone: "UTC" })
        .format(new Date(Date.UTC(2000, month - 1, 1)))
        .replace(".", "");

const formatDecimal = (value: number) =>
    new Intl.NumberFormat("sv-SE", { maximumFractionDigits: 1 }).format(value);

// Rounds the axis maximum up to 1, 2 or 5 times a power of ten, with ~4 gridlines
const niceAxis = (max: number) => {
    const rough = Math.max(max, 1) / 4;
    const power = 10 ** Math.floor(Math.log10(rough));
    const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= rough) ?? rough;
    const stepSize = Math.max(1, step);
    const top = Math.ceil(Math.max(max, 1) / stepSize) * stepSize;

    return { top, ticks: Array.from({ length: top / stepSize + 1 }, (_, i) => i * stepSize) };
};

function StatTile({ label, value, note, hero = false }: { label: string; value: string; note?: string; hero?: boolean }) {
    return (
        <div className="flex flex-col gap-2 rounded-xl border border-border p-6">
            <div className="text-muted-foreground lg:text-2xl xl:text-3xl">{label}</div>
            <div className={(hero ? "text-6xl xl:text-8xl" : "text-5xl xl:text-7xl") + " font-semibold"}>{value}</div>
            {note && <div className="text-muted-foreground lg:text-xl xl:text-2xl">{note}</div>}
        </div>
    );
}

function MonthChart({ months }: { months: MonthCount[] }) {
    const max = Math.max(...months.map((m) => m.count));
    const { top, ticks } = niceAxis(max);
    const current = months[months.length - 1];
    // Direct labels only where they help: the busiest month and the current one
    const labelled = (m: MonthCount) => m === current || (max > 0 && m.count === max);

    return (
        <figure className="rounded-xl border border-border p-6">
            <figcaption className="text-muted-foreground lg:text-2xl xl:text-3xl mb-6">Larm per månad</figcaption>

            <div className="flex gap-3">
                {/* Y axis */}
                <div className="relative h-64 xl:h-96 w-8 text-right text-muted-foreground tabular-nums lg:text-lg xl:text-xl">
                    {ticks.map((tick) => (
                        <span key={tick} className="absolute right-0 translate-y-1/2" style={{ bottom: `${(tick / top) * 100}%` }}>
                            {tick}
                        </span>
                    ))}
                </div>

                <div className="flex-1">
                    {/* Plot: hairline gridlines, bars grow from the baseline */}
                    <div className="relative h-64 xl:h-96">
                        {ticks.map((tick) => (
                            <div key={tick} className="absolute inset-x-0 border-t border-border" style={{ bottom: `${(tick / top) * 100}%` }} />
                        ))}

                        <div className="absolute inset-0 flex items-end">
                            {months.map((m) => (
                                <div
                                    key={`${m.year}-${m.month}`}
                                    className="flex h-full flex-1 flex-col items-center justify-end"
                                    title={`${monthName(m.month, "long")} ${m.year}: ${m.count} larm`}
                                >
                                    {labelled(m) && (
                                        <span className="mb-1 font-semibold lg:text-xl xl:text-2xl">{m.count}</span>
                                    )}
                                    {m.count > 0 && (
                                        <div
                                            className="w-6 rounded-t"
                                            style={{ height: `${(m.count / top) * 100}%`, backgroundColor: BAR_COLOR }}
                                        />
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* X axis */}
                    <div className="mt-2 flex text-muted-foreground lg:text-base xl:text-lg">
                        {months.map((m) => (
                            <div key={`${m.year}-${m.month}`} className="flex-1 text-center">
                                {monthName(m.month, "short").slice(0, 3)}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* The same data as a table, for screen readers */}
            <table className="sr-only">
                <caption>Larm per månad, senaste 12 månaderna</caption>
                <thead>
                    <tr><th scope="col">Månad</th><th scope="col">Antal larm</th></tr>
                </thead>
                <tbody>
                    {months.map((m) => (
                        <tr key={`${m.year}-${m.month}`}><td>{monthName(m.month, "long")} {m.year}</td><td>{m.count}</td></tr>
                    ))}
                </tbody>
            </table>
        </figure>
    );
}

// Ranked list of horizontal bars. "Övrigt" is a remainder, not a type, so it is drawn in grey.
function TypeChart({ types }: { types: TypeShare[] }) {
    if (types.length === 0) {
        return null;
    }

    const max = Math.max(...types.map((t) => t.percent), 1);

    return (
        <figure className="rounded-xl border border-border p-6">
            <figcaption className="text-muted-foreground lg:text-2xl xl:text-3xl mb-6">
                Vanligaste larmtyper
                <span className="block lg:text-lg xl:text-xl">Senaste 12 månaderna</span>
            </figcaption>

            <div className="flex flex-col gap-4 lg:text-xl xl:text-2xl" aria-hidden="true">
                {types.map((t) => (
                    <div key={t.label} title={`${t.label}: ${t.percent} %`}>
                        <div className="flex justify-between gap-4 mb-1">
                            <span>{t.label}</span>
                            <span className="font-semibold tabular-nums">{t.percent} %</span>
                        </div>
                        <div
                            className="h-3 xl:h-4 rounded-r"
                            style={{
                                width: `${Math.max((t.percent / max) * 100, 1)}%`,
                                backgroundColor: t.label === "Övrigt" ? OTHER_COLOR : BAR_COLOR,
                            }}
                        />
                    </div>
                ))}
            </div>

            <table className="sr-only">
                <caption>Vanligaste larmtyper, senaste 12 månaderna</caption>
                <thead>
                    <tr><th scope="col">Larmtyp</th><th scope="col">Andel av larmen</th></tr>
                </thead>
                <tbody>
                    {types.map((t) => (
                        <tr key={t.label}><td>{t.label}</td><td>{t.percent} %</td></tr>
                    ))}
                </tbody>
            </table>
        </figure>
    );
}

export default async function AlarmStats(props: { className?: string }) {
    const stats = await getAlarmStats();

    if (!stats) {
        return null;
    }

    const difference = stats.alarmsThisYear - stats.alarmsSamePeriodLastYear;
    const comparison = difference === 0
        ? "Lika många som samma period i fjol"
        : `${difference > 0 ? "+" : "−"}${Math.abs(difference)} mot samma period i fjol`;

    const days = stats.daysSinceLastAlarm;

    return (
        <div className={(props.className ?? "") + " flex flex-col gap-6"}>
            <div className="lg:text-5xl xl:text-6xl text-center pb-4">Statistik</div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatTile hero label="Larm i år" value={String(stats.alarmsThisYear)} note={comparison} />
                <StatTile
                    label="Dagar sedan senaste larm"
                    value={days === null ? "–" : String(days)}
                />
                <StatTile
                    label="Kvitteringar per larm"
                    value={stats.averageResponsesPerAlarm === null ? "–" : formatDecimal(stats.averageResponsesPerAlarm)}
                    note="Snitt i år"
                />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-[3fr_2fr] gap-6">
                <MonthChart months={stats.alarmsPerMonth} />
                <TypeChart types={stats.alarmTypes} />
            </div>
        </div>
    );
}
