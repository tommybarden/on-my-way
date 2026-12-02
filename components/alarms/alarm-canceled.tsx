'use client'

import {useAlarm} from "@/components/providers/alarm-provider";
import {OctagonAlert} from "lucide-react";

export default function AlarmCanceled(props: { className?: string; }) {
    const {className} = props;
    const {isCanceled} = useAlarm();

    if (isCanceled) {
        return (
            <div
                className={className + ' animate-pulse flex flex-1 w-full min-h-6 bg-popover justify-between items-center rounded-md p-4 py-8 gap-2'}>
                <OctagonAlert color="#ff0000" size="40"/>
                <span className="uppercase tracking-widest text-2xl">Backade</span>
                <OctagonAlert color="#ff0000" size="40"/>
            </div>
        )
    } else {
        return ""
    }
}
