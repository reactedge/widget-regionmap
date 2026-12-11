type WidgetViewProps = {
    title: string | undefined;
};

export function WidgetView({ title }: WidgetViewProps) {
    return title ? <h3 data-regionmap-title>{title}</h3> : null;
}
