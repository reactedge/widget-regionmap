import {useActivityContext} from "../activity/Context/useActivityContext.ts";
import {readWidgetConfig} from "./config/Config.ts";
import {SystemStateProvider} from "../state/System/SystemStateProvider.tsx";
import {WidgetRegionMap} from "../components/WidgetRegionmap.tsx";
import {WidgetView} from "./view/WidgetView.tsx";

type Props = {
    contract: unknown,
    runtime: unknown;
}

export default function WidgetWrapper({contract, runtime}: Props) {
    const activity = useActivityContext()
    const config = readWidgetConfig(contract, runtime, activity);

    const { title, region, center, zoom } = config.data;

    return (
        <SystemStateProvider config={config}>
            <section data-widget="regionmap" aria-label={title || "Working area map"}>
                <WidgetView title={title} />
                <WidgetRegionMap region={region} center={center} zoom={zoom} />
            </section>
        </SystemStateProvider>
    );
};
