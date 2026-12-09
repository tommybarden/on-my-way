import {OTHER_TYPE, TypeShare} from "@/services/server/stats/alarm-types";
import {BAR_COLOR, OTHER_COLOR} from "./format";

// Ranked list of horizontal bars. "Övrigt" is a remainder, not a type, so it is drawn in grey.
export default function TypeChart({types}: { types: TypeShare[] }) {
    if (types.length === 0) {
        return null;
    }

    const max = Math.max(...types.map((t) => t.percent), 1);

    return (
        <figure className="flex flex-col rounded-xl border border-border p-6">
            <figcaption className="text-muted-foreground lg:text-2xl xl:text-3xl mb-4">
                Vanligaste larmtyper
                <span className="block lg:text-lg xl:text-xl">Senaste 12 månaderna</span>
            </figcaption>

            <div className="flex flex-1 flex-col justify-around gap-2 lg:text-lg xl:text-xl" aria-hidden="true">
                {types.map((t) => (
                    <div key={t.label} title={`${t.label}: ${t.percent} %`}>
                        <div className="flex justify-between gap-4">
                            <span>{t.label}</span>
                            <span className="font-semibold tabular-nums">{t.percent} %</span>
                        </div>
                        <div
                            className="h-2 rounded-r"
                            style={{
                                width: `${Math.max((t.percent / max) * 100, 1)}%`,
                                backgroundColor: t.label === OTHER_TYPE ? OTHER_COLOR : BAR_COLOR,
                            }}
                        />
                    </div>
                ))}
            </div>

            <table className="sr-only">
                <caption>Vanligaste larmtyper, senaste 12 månaderna</caption>
                <thead>
                <tr>
                    <th scope="col">Larmtyp</th>
                    <th scope="col">Andel av larmen</th>
                </tr>
                </thead>
                <tbody>
                {types.map((t) => (
                    <tr key={t.label}>
                        <td>{t.label}</td>
                        <td>{t.percent} %</td>
                    </tr>
                ))}
                </tbody>
            </table>
        </figure>
    );
}
