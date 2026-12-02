import AlarmCanceled from "@/components/alarms/alarm-canceled";
import AlarmListener from "@/components/alarms/alarm-listener";
import MapLink from "@/components/alarms/map-link";
import OngoingAlarm from "@/components/alarms/ongoing-alarm";
import ConfirmButtons from "@/components/confirms/confirm-buttons";
import ConfirmedList from "@/components/confirms/confirmed-list";
import StartedUnitsList from "@/components/confirms/started-units";
import { AlarmProvider } from "@/components/providers/alarm-provider";
import { UsersProvider } from "@/components/providers/users-provider";
import { getOngoingAlarm, isCanceledAlarm } from "@/services/client/alarms";
import { getAllUsers } from "@/services/server/users";
import { FireExtinguisher } from "lucide-react";

export default async function ProfilePage() {

    const current_alarm = await getOngoingAlarm();

    if (!current_alarm) {
        return (
            <div className="flex flex-col justify-center items-center gap-4 h-64">
                <FireExtinguisher size={100} strokeWidth={1} />
                <div>Inget pågående larm</div>
                <AlarmListener />
            </div>
        )
    }

    // The logged-in user comes from CurrentUserProvider in app/(secure)/layout.tsx
    const [isCanceled, users] = await Promise.all([isCanceledAlarm(), getAllUsers()]);

    return (
        <UsersProvider users={users ?? {}}>
            <AlarmProvider alarm={current_alarm} isCanceled={isCanceled}>
                <div className="flex-1 w-full flex flex-col gap-2">

                    <AlarmListener />
                    <AlarmCanceled className="rounded-md border-accent border-2" />
                    <OngoingAlarm className="rounded-md border-accent border-2" />
                    <MapLink className="rounded-md border-accent border-2" />
                    <ConfirmButtons className="rounded-md border-accent border-2" />
                    <StartedUnitsList className="rounded-md border-accent border-2" />
                    <ConfirmedList className="rounded-md border-accent border-2" />

                </div>
            </AlarmProvider>
        </UsersProvider>
    );
}
