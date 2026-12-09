// A number with a label. "hero" is the largest, "small" is for the row below the charts.
const SIZES = {
    hero: {
        box: "gap-2 p-6",
        label: "lg:text-2xl xl:text-3xl",
        value: "text-6xl xl:text-8xl",
        suffix: "lg:text-2xl xl:text-3xl",
        note: "lg:text-xl xl:text-2xl",
    },
    normal: {
        box: "gap-2 p-6",
        label: "lg:text-2xl xl:text-3xl",
        value: "text-5xl xl:text-7xl",
        suffix: "lg:text-2xl xl:text-3xl",
        note: "lg:text-xl xl:text-2xl",
    },
    small: {
        box: "px-6 py-3",
        label: "lg:text-lg xl:text-xl",
        value: "text-4xl xl:text-5xl",
        suffix: "lg:text-lg xl:text-xl",
        note: "lg:text-base xl:text-lg",
    },
};

export default function StatTile({label, value, suffix, note, size = "normal"}: {
    label: string;
    value: string;
    suffix?: string; // smaller text after the value, e.g. "av 35 aktiva"
    note?: string;
    size?: keyof typeof SIZES;
}) {
    const s = SIZES[size];

    return (
        <div className={`flex flex-col rounded-xl border border-border ${s.box}`}>
            <div className={`text-muted-foreground ${s.label}`}>{label}</div>
            <div>
                <span className={`${s.value} font-semibold`}>{value}</span>
                {suffix && <span className={`ml-3 text-muted-foreground ${s.suffix}`}>{suffix}</span>}
            </div>
            {note && <div className={`text-muted-foreground ${s.note}`}>{note}</div>}
        </div>
    );
}
