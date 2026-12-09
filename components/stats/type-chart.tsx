import {OTHER_TYPE, TypeShare} from "@/services/server/stats/alarm-types";
import RankedChart from "./ranked-chart";

// "Övrigt" is a remainder, not a type, so it is drawn in grey
export default function TypeChart({types}: { types: TypeShare[] }) {
    return (
        <RankedChart
            title="Vanligaste larmtyper"
            columnName="Larmtyp"
            items={types.map((t) => ({...t, muted: t.label === OTHER_TYPE}))}
        />
    );
}
