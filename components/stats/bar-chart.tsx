import {BAR_COLOR, niceAxis} from "./format";

export interface Bar {
    key: string;
    axisLabel: string; // under the bar; empty to leave a gap (e.g. every third hour only)
    name: string; // full name, for the tooltip and the screen reader table
    count: number;
    labelled?: boolean; // show the count above the bar
}

// Vertical bars counting alarms, with a y axis and hairline gridlines.
// The busiest bar always gets its count on top; callers can label more bars.
export default function BarChart({title, subtitle, bars, columnName}: {
    title: string;
    subtitle?: string;
    bars: Bar[];
    columnName: string; // heading of the first column in the screen reader table
}) {
    const max = Math.max(...bars.map((b) => b.count));
    const {top, ticks} = niceAxis(max);
    const labelled = (b: Bar) => b.labelled || (max > 0 && b.count === max);

    return (
        <figure className="flex flex-col rounded-xl border border-border p-6">
            <figcaption className="text-muted-foreground lg:text-2xl xl:text-3xl mb-6">
                {title}
                {subtitle && <span className="block lg:text-lg xl:text-xl">{subtitle}</span>}
            </figcaption>

            {/* Fills the height the figure gets: the y axis and plot share the first row, the x axis sits below */}
            <div className="grid flex-1 min-h-56 grid-cols-[2rem_1fr] grid-rows-[1fr_auto] gap-x-3">
                {/* Y axis */}
                <div className="relative text-right text-muted-foreground tabular-nums lg:text-lg xl:text-xl">
                    {ticks.map((tick) => (
                        <span key={tick} className="absolute right-0 translate-y-1/2"
                              style={{bottom: `${(tick / top) * 100}%`}}>
                            {tick}
                        </span>
                    ))}
                </div>

                {/* Plot: hairline gridlines, bars grow from the baseline */}
                <div className="relative">
                    {ticks.map((tick) => (
                        <div key={tick} className="absolute inset-x-0 border-t border-border"
                             style={{bottom: `${(tick / top) * 100}%`}}/>
                    ))}

                    <div className="absolute inset-0 flex items-end">
                        {bars.map((b) => (
                            <div
                                key={b.key}
                                className="flex h-full flex-1 flex-col items-center justify-end"
                                title={`${b.name}: ${b.count} larm`}
                            >
                                {labelled(b) && (
                                    <span className="mb-1 font-semibold lg:text-xl xl:text-2xl">{b.count}</span>
                                )}
                                {b.count > 0 && (
                                    <div
                                        className="w-3/5 max-w-6 rounded-t"
                                        style={{height: `${(b.count / top) * 100}%`, backgroundColor: BAR_COLOR}}
                                    />
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {/* X axis */}
                <div className="col-start-2 mt-2 flex text-muted-foreground lg:text-base xl:text-lg">
                    {bars.map((b) => (
                        <div key={b.key} className="flex-1 text-center whitespace-nowrap">
                            {b.axisLabel}
                        </div>
                    ))}
                </div>
            </div>

            {/* The same data as a table, for screen readers */}
            <table className="sr-only">
                <caption>{title}{subtitle ? `, ${subtitle.toLowerCase()}` : ""}</caption>
                <thead>
                <tr>
                    <th scope="col">{columnName}</th>
                    <th scope="col">Antal larm</th>
                </tr>
                </thead>
                <tbody>
                {bars.map((b) => (
                    <tr key={b.key}>
                        <td>{b.name}</td>
                        <td>{b.count}</td>
                    </tr>
                ))}
                </tbody>
            </table>
        </figure>
    );
}
