import { AdminClient, fetchAll } from "./fetch";

// A user is active after responding to at least this many alarms in the period
const ACTIVE_MIN_ALARMS = 2;

// Response times above this are left out of the time statistics: a unit starting or a member
// arriving that late is not a normal turnout, and it would skew the averages
export const MAX_RESPONSE_MINUTES = 30;

// All responses to the given alarms
const fetchResponses = async (supabase: AdminClient, alarmIds: number[]) => {
    if (alarmIds.length === 0) return [];

    return fetchAll<{ alarm_id: number; created_by: string; minutes: number | null }>((from, to) =>
        supabase
            .from("Responses")
            .select("alarm_id, created_by, minutes")
            .in("alarm_id", alarmIds)
            .order("id")
            .range(from, to)
    );
};

// Average responses per alarm, how many users are active, and the average minutes to the
// station that responders reported. Every response counts towards the first two; "Far direkt"
// (negative minutes, straight to the scene) is left out of the average time.
export const responseStats = async (supabase: AdminClient, alarmIds: number[]) => {
    const responses = await fetchResponses(supabase, alarmIds);

    const alarmsPerUser = new Map<string, Set<number>>();
    for (const response of responses) {
        const ids = alarmsPerUser.get(response.created_by) ?? new Set<number>();
        ids.add(response.alarm_id);
        alarmsPerUser.set(response.created_by, ids);
    }

    const toStation = responses
        .filter((r) => r.minutes !== null && r.minutes >= 0 && r.minutes <= MAX_RESPONSE_MINUTES)
        .map((r) => r.minutes as number);

    return {
        averageEtaMinutes: toStation.length > 0 ? toStation.reduce((sum, m) => sum + m, 0) / toStation.length : null,
        averageResponsesPerAlarm: alarmIds.length > 0 ? responses.length / alarmIds.length : null,
        activeUsers: [...alarmsPerUser.values()].filter((ids) => ids.size >= ACTIVE_MIN_ALARMS).length,
    };
};
