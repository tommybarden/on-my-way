export interface TypeShare {
    label: string;
    percent: number; // 0-100, rounded
}

const TOP_TYPES = 5;
export const OTHER_TYPE = "Övrigt";

// Incident type from the alarm text. SMS alarms read "Klass: <level> - <type>." where the
// type is optional; reinforcement requests start with "Typ av förstärkning".
// Without a type, a response level says nothing about the incident and counts as "Övrigt",
// while other classes (e.g. "Personsökaralarm") are kept as they are.
const RESPONSE_LEVELS = ["Litet Alarm", "Grundalarm", "Räddning"];

export const alarmType = (description: string | null): string => {
    const text = description?.trim() ?? "";

    if (text.startsWith("Typ av förstärkning")) return "Förstärkning";

    const alarmClass = text.match(/^Klass:\s*([^.;]+)/)?.[1].trim();
    if (!alarmClass) return OTHER_TYPE;

    const [level, type] = alarmClass.split(/\s+-\s+/);

    if (type?.trim()) return type.trim();

    return RESPONSE_LEVELS.includes(level.trim()) ? OTHER_TYPE : level.trim() || OTHER_TYPE;
};

// Share of each type, the top ones by count and the rest folded into "Övrigt"
export const typeShares = (descriptions: (string | null)[]): TypeShare[] => {
    if (descriptions.length === 0) return [];

    const counts = new Map<string, number>();
    for (const description of descriptions) {
        const type = alarmType(description);
        counts.set(type, (counts.get(type) ?? 0) + 1);
    }

    const ranked = [...counts.entries()]
        .filter(([type]) => type !== OTHER_TYPE)
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "sv"));

    const top = ranked.slice(0, TOP_TYPES);
    const rest = descriptions.length - top.reduce((sum, [, count]) => sum + count, 0);
    const percent = (count: number) => Math.round((count / descriptions.length) * 100);

    const shares = top.map(([label, count]) => ({ label, percent: percent(count) }));
    if (rest > 0) shares.push({ label: OTHER_TYPE, percent: percent(rest) });

    return shares;
};
