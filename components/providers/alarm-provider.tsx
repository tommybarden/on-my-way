'use client'

import {Alarm} from "@/utils/types";
import {createContext, ReactNode, useContext, useMemo} from "react";

type AlarmContextValue = {
    alarm: Alarm;
    isCanceled: boolean;
};

const AlarmContext = createContext<AlarmContextValue | null>(null);

// The ongoing alarm for the page. The page fetches it on the server and provides it here,
// so components below can read it with useAlarm() instead of through props.
export function AlarmProvider({alarm, isCanceled, children}: AlarmContextValue & { children: ReactNode }) {
    const value = useMemo(() => ({alarm, isCanceled}), [alarm, isCanceled]);

    return <AlarmContext.Provider value={value}>{children}</AlarmContext.Provider>;
}

export function useAlarm() {
    const context = useContext(AlarmContext);

    if (!context) {
        throw new Error("useAlarm must be used inside <AlarmProvider>");
    }

    return context;
}
