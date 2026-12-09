import {BAR_COLOR, OTHER_COLOR} from "./format";

export interface RankedItem {
    label: string;
    percent: number; // 0-100
    muted?: boolean; // a remainder such as "Övrigt": drawn in grey
}

// Ranked list of horizontal bars with a percentage each, largest first
export default function RankedChart({title, items, columnName}: {
    title: string;
    items: RankedItem[];
    columnName: string; // heading of the first column in the screen reader table
}) {
    if (items.length === 0) {
        return null;
    }

    const max = Math.max(...items.map((i) => i.percent), 1);

    return (
        <figure className="flex flex-col rounded-xl border border-border p-6">
            <figcaption className="text-muted-foreground lg:text-2xl xl:text-3xl mb-4">{title}</figcaption>

            <div className="flex flex-1 flex-col justify-around gap-2 lg:text-lg xl:text-xl" aria-hidden="true">
                {items.map((i) => (
                    <div key={i.label} title={`${i.label}: ${i.percent} %`}>
                        <div className="flex justify-between gap-4">
                            <span>{i.label}</span>
                            <span className="font-semibold tabular-nums">{i.percent} %</span>
                        </div>
                        <div
                            className="h-2 rounded-r"
                            style={{
                                width: `${Math.max((i.percent / max) * 100, 1)}%`,
                                backgroundColor: i.muted ? OTHER_COLOR : BAR_COLOR,
                            }}
                        />
                    </div>
                ))}
            </div>

            <table className="sr-only">
                <caption>{title}</caption>
                <thead>
                <tr>
                    <th scope="col">{columnName}</th>
                    <th scope="col">Andel av larmen</th>
                </tr>
                </thead>
                <tbody>
                {items.map((i) => (
                    <tr key={i.label}>
                        <td>{i.label}</td>
                        <td>{i.percent} %</td>
                    </tr>
                ))}
                </tbody>
            </table>
        </figure>
    );
}
