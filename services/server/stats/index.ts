// Statistics for the idle dashboard. Each calculation lives in its own file;
// getAlarmStats fetches what they need and puts the results together.
import { createAdminClient } from "@/utils/supabase/server";
import { TypeShare, typeShares } from "./alarm-types";
import { responseStats } from "./responses";
import { stationHoursPerDay } from "./staffing";
import { unitStats, VehicleShare } from "./units";
import { daysBetween, localDate, localTime, startOfLocalMonth } from "./time";

export { alarmType, OTHER_TYPE } from "./alarm-types";
export type { TypeShare } from "./alarm-types";
export type { VehicleShare } from "./units";

export interface MonthCount {
    year: number;
    month: number; // 1-12
    count: number;
}

export interface AlarmStats {
    alarmsThisYear: number;
    alarmsSamePeriodLastYear: number;
    daysSinceLastAlarm: number | null;
    averageResponsesPerAlarm: number | null; // last 12 months
    activeUsers: number; // users who responded to 2 or more alarms in the last 12 months
    alarmsPerMonth: MonthCount[]; // the last 12 months, oldest first, current month last
    alarmsPerWeekday: number[]; // last 12 months, 7 counts, Monday first
    alarmsPerHour: number[]; // last 12 months, 24 counts, hour 0 first (local time)
    alarmTypes: TypeShare[]; // the most common incident types of the last 12 months, "Övrigt" last
    stationHoursPerDay: number | null; // average hours per day the station was staffed, last 12 months
    averageEtaMinutes: number | null; // average minutes to the station that responders reported (up to MAX_RESPONSE_MINUTES)
    firstUnitMinutes: number | null; // median minutes from alarm until the first own unit started (up to MAX_RESPONSE_MINUTES)
    vehicles: VehicleShare[]; // own units by share of alarms they started on, most used first
}

export const getAlarmStats = async (now = new Date()): Promise<AlarmStats | null> => {
    try {
        const supabase = createAdminClient();
        const today = localDate(now);

        // Everything from the start of last year covers both "this year vs last year"
        // and the last 12 months. One day of margin for the UTC/local offset.
        const since = new Date(Date.UTC(today.year - 1, 0, 1) - 86_400_000).toISOString();

        const [{ data: alarms, error: alarmsError }, { data: latest, error: latestError }] = await Promise.all([
            supabase.from("Alarms").select("id, created_at, description").gte("created_at", since),
            supabase.from("Alarms").select("created_at").order("created_at", { ascending: false }).limit(1).maybeSingle(),
        ]);

        if (alarmsError) throw alarmsError;
        if (latestError) throw latestError;

        const dated = (alarms ?? []).map((alarm) => ({
            id: alarm.id as number,
            createdAt: new Date(alarm.created_at).getTime(),
            description: alarm.description as string | null,
            ...localTime(new Date(alarm.created_at)),
        }));

        const thisYear = dated.filter((alarm) => alarm.year === today.year);

        const samePeriodLastYear = dated.filter((alarm) =>
            alarm.year === today.year - 1 &&
            (alarm.month < today.month || (alarm.month === today.month && alarm.day <= today.day))
        );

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

        // The same window as the month chart: from the first day of the month 11 months ago
        const firstMonth = today.year * 12 + today.month - 12;
        const lastTwelveMonths = dated.filter((alarm) => alarm.year * 12 + alarm.month - 1 >= firstMonth);

        const alarmsPerWeekday = Array.from({ length: 7 }, (_, weekday) =>
            lastTwelveMonths.filter((alarm) => alarm.weekday === weekday).length);
        const alarmsPerHour = Array.from({ length: 24 }, (_, hour) =>
            lastTwelveMonths.filter((alarm) => alarm.hour === hour).length);

        const firstMonthYear = Math.floor(firstMonth / 12);
        const windowStart = startOfLocalMonth(firstMonthYear, firstMonth - firstMonthYear * 12 + 1);

        const [responses, stationHours, units] = await Promise.all([
            responseStats(supabase, lastTwelveMonths.map((alarm) => alarm.id)),
            stationHoursPerDay(supabase, windowStart, now),
            unitStats(supabase, lastTwelveMonths),
        ]);

        return {
            alarmsThisYear: thisYear.length,
            alarmsSamePeriodLastYear: samePeriodLastYear.length,
            daysSinceLastAlarm: latest ? daysBetween(new Date(latest.created_at), now) : null,
            averageResponsesPerAlarm: responses.averageResponsesPerAlarm,
            activeUsers: responses.activeUsers,
            alarmsPerMonth,
            alarmsPerWeekday,
            alarmsPerHour,
            alarmTypes: typeShares(lastTwelveMonths.map((alarm) => alarm.description)),
            stationHoursPerDay: stationHours,
            averageEtaMinutes: responses.averageEtaMinutes,
            firstUnitMinutes: units.firstUnitMinutes,
            vehicles: units.vehicles,
        };
    } catch (e) {
        console.error("Error in getAlarmStats:", e);
        return null;
    }
};
