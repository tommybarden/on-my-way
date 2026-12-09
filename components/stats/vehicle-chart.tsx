import {VehicleShare} from "@/services/server/stats/units";
import RankedChart from "./ranked-chart";

// The station's own units, by the share of alarms they started on (shares add up to more than 100 %)
export default function VehicleChart({vehicles}: { vehicles: VehicleShare[] }) {
    return <RankedChart title="Mest använda fordon" columnName="Fordon" items={vehicles}/>;
}
