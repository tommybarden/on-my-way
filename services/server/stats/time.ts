// Date helpers for the station's time zone
export const TIME_ZONE = "Europe/Helsinki";

// Calendar date of a moment in the station's time zone, so years, months and days
// switch at local midnight rather than UTC midnight
export const localDate = (date: Date) => {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(date);

    const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);

    return { year: get("year"), month: get("month"), day: get("day") };
};

// Local date plus the hour (0-23) and weekday (0 = Monday ... 6 = Sunday)
export const localTime = (date: Date) => {
    const day = localDate(date);
    const hour = Number(new Intl.DateTimeFormat("en-GB", {timeZone: TIME_ZONE, hour: "2-digit", hourCycle: "h23"}).format(date));
    const weekday = (new Date(Date.UTC(day.year, day.month - 1, day.day)).getUTCDay() + 6) % 7;

    return {...day, hour, weekday};
};

// Whole calendar days between two moments, counted in local dates
export const daysBetween = (from: Date, to: Date) => {
    const a = localDate(from);
    const b = localDate(to);

    return Math.round((Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / 86_400_000);
};

// The station's offset from UTC at a moment, in minutes (e.g. 120 for UTC+2)
const offsetMinutes = (date: Date) => {
    const name = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, timeZoneName: "longOffset" })
        .formatToParts(date)
        .find((part) => part.type === "timeZoneName")?.value ?? "GMT";

    const match = name.match(/GMT([+-])(\d{2}):(\d{2})/);
    if (!match) return 0;

    return (match[1] === "-" ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3]));
};

// Local midnight on the first day of a month, as a moment in time
export const startOfLocalMonth = (year: number, month: number) => {
    const utcMidnight = Date.UTC(year, month - 1, 1);

    return new Date(utcMidnight - offsetMinutes(new Date(utcMidnight)) * 60_000);
};
