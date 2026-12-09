import {getAlarmStats} from "@/services/server/stats";
import {formatDecimal} from "./format";
import HourChart from "./hour-chart";
import MonthChart from "./month-chart";
import StatTile from "./stat-tile";
import TypeChart from "./type-chart";
import WeekdayChart from "./weekday-chart";

// The statistics column of the idle dashboard: fetches the numbers and lays out the pieces
export default async function AlarmStats(props: { className?: string }) {
    const stats = await getAlarmStats();

    if (!stats) {
        return null;
    }

    const difference = stats.alarmsThisYear - stats.alarmsSamePeriodLastYear;
    const comparison = difference === 0
        ? "Lika många som samma period i fjol"
        : `${difference > 0 ? "+" : "−"}${Math.abs(difference)} mot samma period i fjol`;

    const days = stats.daysSinceLastAlarm;

    return (
        <div className={(props.className ?? "") + " flex flex-col gap-4"}>
            <div className="lg:text-5xl xl:text-6xl text-center pb-4">Statistik</div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatTile size="hero" label="Larm i år" value={String(stats.alarmsThisYear)} note={comparison}/>
                <StatTile
                    label="Dagar sedan senaste larm"
                    value={days === null ? "–" : String(days)}
                />
                <StatTile
                    label="Kvitteringar per larm"
                    value={stats.averageResponsesPerAlarm === null ? "–" : formatDecimal(stats.averageResponsesPerAlarm)}
                    suffix={stats.activeUsers > 0 ? `av ${stats.activeUsers} aktiva` : undefined}
                    note="Senaste 12 månaderna"
                />
            </div>

            <div className="grid flex-1 grid-cols-1 xl:grid-cols-[3fr_2fr] gap-6">
                <MonthChart months={stats.alarmsPerMonth}/>
                <TypeChart types={stats.alarmTypes}/>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-[2fr_3fr] gap-6">
                <WeekdayChart counts={stats.alarmsPerWeekday}/>
                <HourChart counts={stats.alarmsPerHour}/>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatTile size="small"
                    label="Beredskap på stationen"
                    value={stats.stationHoursPerDay === null ? "–" : `${formatDecimal(stats.stationHoursPerDay)} h`}
                    suffix={stats.stationHoursPerDay === null ? undefined : "per dygn"}
                    note="Senaste 12 månaderna"
                />
            </div>
        </div>
    );
}
