export default function EmptyState({ icon: Icon, title, description }) {
    return (
        <div className="flex min-h-48 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 px-6 py-10 text-center">
            <div className="mb-4 flex size-12 items-center justify-center rounded-lg border border-border bg-background text-alpha">
                <Icon className="size-6" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-foreground">{title}</p>
            <p className="mt-1 max-w-md text-sm leading-6 text-muted-foreground">
                {description}
            </p>
        </div>
    );
}
