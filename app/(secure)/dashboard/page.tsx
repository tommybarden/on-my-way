import OngoingAlarm from "@/components/alarms/ongoing-alarm";
import AlarmList from "@/components/alarms/alarm-list";
import AlarmListener from "@/components/alarms/alarm-listener";
import ConfirmedList from "@/components/confirms/confirmed-list";
import AlarmMap from "@/components/alarms/alarm-map";
import {getOngoingAlarm, isCanceledAlarm} from "@/services/client/alarms";
import {getAllUsers} from "@/services/server/users";
import StartedUnitsList from "@/components/confirms/started-units";
import ScreenSaver from "@/components/default/dashboard-screensaver";
import AlarmCanceled from "@/components/alarms/alarm-canceled";
import UsersList from "@/components/default/all-users";
import {AlarmProvider} from "@/components/providers/alarm-provider";
import {UsersProvider} from "@/components/providers/users-provider";

export const revalidate = 0

export default async function DashboardPage() {

    const [current_alarm, isCanceled, users] = await Promise.all([
        getOngoingAlarm(),
        isCanceledAlarm(),
        getAllUsers(),
    ]);

    if (!current_alarm) {
        return (
            <UsersProvider users={users ?? {}}>
                <ScreenSaver/>
                <AlarmListener/>
                <div className="flex flex-grow gap-6 justify-around">
                    <div className="basis-1/4">
                        <AlarmList/>
                    </div>
                    <div className="basis-2/4">
                        <UsersList/>
                    </div>
                </div>
            </UsersProvider>
        )
    }

    return (
        <UsersProvider users={users ?? {}}>
            <AlarmProvider alarm={current_alarm} isCanceled={isCanceled}>
                <AlarmListener/>
                <div className="basis-3/5">
                    <AlarmMap className="min-h-[60rem] h-[60vh]"/>
                    <OngoingAlarm className="rounded-md border-accent border-2 w-full"/>
                </div>
                <div className="basis-2/5">
                    <AlarmCanceled className="rounded-md border-accent border-2 mb-4 text-4xl p-10 h-20"/>
                    <StartedUnitsList className="rounded-md border-accent border-2 mb-4"/>
                    <ConfirmedList className="rounded-md border-accent border-2 min-w-md"/>
                </div>
            </AlarmProvider>
        </UsersProvider>
    );
}
