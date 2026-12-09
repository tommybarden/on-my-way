import { AdminClient, fetchAll } from "./fetch";

// A user is active after responding to at least this many alarms in the period
const ACTIVE_MIN_ALARMS = 2;

// All responses to the given alarms
const fetchResponses = async (supabase: AdminClient, alarmIds: number[]) => {
    if (alarmIds.length === 0) return [];

    return fetchAll<{ alarm_id: number; created_by: string }>((from, to) =>
        supabase
            .from("Responses")
            .select("alarm_id, created_by")
            .in("alarm_id", alarmIds)
            .order("id")
            .range(from, to)
    );
};

// Average responses per alarm, and how many users are active. Every response counts,
// "Far direkt" (negative minutes) included.
export const responseStats = async (supabase: AdminClient, alarmIds: number[]) => {
    const responses = await fetchResponses(supabase, alarmIds);

    const alarmsPerUser = new Map<string, Set<number>>();
    for (const response of responses) {
        const ids = alarmsPerUser.get(response.created_by) ?? new Set<number>();
        ids.add(response.alarm_id);
        alarmsPerUser.set(response.created_by, ids);
    }

    return {
        averageResponsesPerAlarm: alarmIds.length > 0 ? responses.length / alarmIds.length : null,
        activeUsers: [...alarmsPerUser.values()].filter((ids) => ids.size >= ACTIVE_MIN_ALARMS).length,
    };
};
