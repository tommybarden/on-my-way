import { createAdminClient } from "@/utils/supabase/server";

const TIME_ZONE = "Europe/Helsinki";

export interface MonthCount {
    year: number;
    month: number; // 1-12
    count: number;
}

export interface AlarmStats {
    alarmsThisYear: number;
    alarmsSamePeriodLastYear: number;
    daysSinceLastAlarm: number | null;
    averageResponsesPerAlarm: number | null;
    alarmsPerMonth: MonthCount[]; // the last 12 months, oldest first, current month last
}

// Calendar date of a moment in the station's time zone, so years, months and days
// switch at local midnight rather than UTC midnight.
const localDate = (date: Date) => {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(date);

    const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);

    return { year: get("year"), month: get("month"), day: get("day") };
};

const daysBetween = (from: Date, to: Date) => {
    const a = localDate(from);
    const b = localDate(to);

    return Math.round((Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / 86_400_000);
};

export const getAlarmStats = async (now = new Date()): Promise<AlarmStats | null> => {
    try {
        const supabase = createAdminClient();
        const today = localDate(now);

        // Everything from the start of last year covers both "this year vs last year"
        // and the last 12 months. One day of margin for the UTC/local offset.
        const since = new Date(Date.UTC(today.year - 1, 0, 1) - 86_400_000).toISOString();

        const [{ data: alarms, error: alarmsError }, { data: latest, error: latestError }] = await Promise.all([
            supabase.from("Alarms").select("id, created_at").gte("created_at", since),
            supabase.from("Alarms").select("created_at").order("created_at", { ascending: false }).limit(1).maybeSingle(),
        ]);

        if (alarmsError) throw alarmsError;
        if (latestError) throw latestError;

        const dated = (alarms ?? []).map((alarm) => ({ id: alarm.id as number, ...localDate(new Date(alarm.created_at)) }));

        const thisYear = dated.filter((alarm) => alarm.year === today.year);

        const samePeriodLastYear = dated.filter((alarm) =>
            alarm.year === today.year - 1 &&
            (alarm.month < today.month || (alarm.month === today.month && alarm.day <= today.day))
        );

        // Responses are counted, not fetched, so the row limit of a select never applies
        let averageResponsesPerAlarm: number | null = null;

        if (thisYear.length > 0) {
            const { count, error } = await supabase
                .from("Responses")
                .select("id", { count: "exact", head: true })
                .in("alarm_id", thisYear.map((alarm) => alarm.id));

            if (error) throw error;

            averageResponsesPerAlarm = (count ?? 0) / thisYear.length;
        }

        const alarmsPerMonth: MonthCount[] = [];

        for (let offset = 11; offset >= 0; offset--) {
            const monthIndex = today.month - 1 - offset; // may be negative: previous year
            const year = today.year + Math.floor(monthIndex / 12);
            const month = ((monthIndex % 12) + 12) % 12 + 1;

            alarmsPerMonth.push({
                year,
                month,
                count: dated.filter((alarm) => alarm.year === year && alarm.month === month).length,
            });
        }

        return {
            alarmsThisYear: thisYear.length,
            alarmsSamePeriodLastYear: samePeriodLastYear.length,
            daysSinceLastAlarm: latest ? daysBetween(new Date(latest.created_at), now) : null,
            averageResponsesPerAlarm,
            alarmsPerMonth,
        };
    } catch (e) {
        console.error("Error in getAlarmStats:", e);
        return null;
    }
};
