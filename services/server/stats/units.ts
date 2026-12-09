import { isOwnUnit } from "@/utils/helpers";
import { AdminClient, fetchAll } from "./fetch";
import { MAX_RESPONSE_MINUTES } from "./responses";

export interface VehicleShare {
    label: string; // unit, e.g. "J11"
    percent: number; // share of the alarms it started on, 0-100, rounded
}

const TOP_VEHICLES = 5;

const median = (values: number[]) => {
    if (values.length === 0) return null;

    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);

    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

// How quickly the station's own units leave, and which of them go out most.
// Only own units count (see NEXT_PUBLIC_OWN_UNIT_PREFIX); every unit is saved once per alarm.
export const unitStats = async (supabase: AdminClient, alarms: { id: number; createdAt: number }[]) => {
    const starts = alarms.length === 0 ? [] : await fetchAll<{ alarm_id: number; unit: string; created_at: string }>((from, to) =>
        supabase
            .from("Unit_starts")
            .select("alarm_id, unit, created_at")
            .in("alarm_id", alarms.map((alarm) => alarm.id))
            .order("id")
            .range(from, to)
    );

    const alarmTimes = new Map(alarms.map((alarm) => [alarm.id, alarm.createdAt]));
    const firstStart = new Map<number, number>(); // alarm id -> minutes until the first own unit started
    const alarmsPerUnit = new Map<string, Set<number>>();

    for (const start of starts) {
        const unit = start.unit?.trim();
        const alarmAt = alarmTimes.get(start.alarm_id);
        if (!unit || !isOwnUnit(unit) || alarmAt === undefined) continue;

        const minutes = (new Date(start.created_at).getTime() - alarmAt) / 60_000;
        if (minutes >= 0 && minutes <= MAX_RESPONSE_MINUTES) {
            firstStart.set(start.alarm_id, Math.min(firstStart.get(start.alarm_id) ?? Infinity, minutes));
        }

        const ids = alarmsPerUnit.get(unit) ?? new Set<number>();
        ids.add(start.alarm_id);
        alarmsPerUnit.set(unit, ids);
    }

    const vehicles: VehicleShare[] = [...alarmsPerUnit.entries()]
        .map(([label, ids]) => ({ label, count: ids.size }))
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "sv"))
        .slice(0, TOP_VEHICLES)
        .map(({ label, count }) => ({ label, percent: Math.round((count / alarms.length) * 100) }));

    return {
        firstUnitMinutes: median([...firstStart.values()]), // median over alarms with a start in time
        vehicles,
    };
};
