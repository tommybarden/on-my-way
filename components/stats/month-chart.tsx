import {MonthCount} from "@/services/server/stats";
import {BAR_COLOR, monthName, niceAxis} from "./format";

export default function MonthChart({ months }: { months: MonthCount[] }) {
    const max = Math.max(...months.map((m) => m.count));
    const { top, ticks } = niceAxis(max);
    const current = months[months.length - 1];
    // Direct labels only where they help: the busiest month and the current one
    const labelled = (m: MonthCount) => m === current || (max > 0 && m.count === max);

    return (
        <figure className="flex flex-col rounded-xl border border-border p-6">
            <figcaption className="text-muted-foreground lg:text-2xl xl:text-3xl mb-6">Larm per månad</figcaption>

            {/* Fills the height the figure gets: the y axis and plot share the first row, the x axis sits below */}
            <div className="grid flex-1 min-h-56 grid-cols-[2rem_1fr] grid-rows-[1fr_auto] gap-x-3">
                {/* Y axis */}
                <div className="relative text-right text-muted-foreground tabular-nums lg:text-lg xl:text-xl">
                    {ticks.map((tick) => (
                        <span key={tick} className="absolute right-0 translate-y-1/2" style={{ bottom: `${(tick / top) * 100}%` }}>
                            {tick}
                        </span>
                    ))}
                </div>

                {/* Plot: hairline gridlines, bars grow from the baseline */}
                <div className="relative">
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
                <div className="col-start-2 mt-2 flex text-muted-foreground lg:text-base xl:text-lg">
                    {months.map((m) => (
                        <div key={`${m.year}-${m.month}`} className="flex-1 text-center">
                            {monthName(m.month, "short").slice(0, 3)}
                        </div>
                    ))}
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
