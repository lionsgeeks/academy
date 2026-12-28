import { ExternalLink, File, FileText, Link2, Paperclip } from 'lucide-react';

import EmptyState from './EmptyState';

function resourceIcon(type) {
    if (type === 'link') return <Link2 className="size-5" aria-hidden="true" />;
    if (type === 'pdf' || type === 'doc') return <FileText className="size-5" aria-hidden="true" />;
    return <File className="size-5" aria-hidden="true" />;
}

function ResourceCard({ resource, safeUrl }) {
    const content = (
        <>
            <div className="flex min-w-0 items-start gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-alpha text-beta">
                    {resourceIcon(resource.type)}
                </span>
                <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-foreground">
                        {resource.name}
                    </span>
                    <span className="mt-1 block truncate text-xs text-muted-foreground">
                        {resource.meta || resource.type}
                    </span>
                    {!safeUrl && (
                        <span className="mt-2 inline-flex rounded-md border border-border bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                            Link unavailable
                        </span>
                    )}
                </span>
            </div>

            {safeUrl && (
                <span className="inline-flex shrink-0 items-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground transition group-hover:border-alpha group-hover:text-alpha">
                    Open
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                </span>
            )}
        </>
    );

    if (!safeUrl) {
        return (
            <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/40 px-4 py-4 opacity-80">
                {content}
            </div>
        );
    }

    return (
        <a
            href={safeUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="group flex items-center justify-between gap-4 rounded-lg border border-border bg-card px-4 py-4 shadow-sm transition hover:border-alpha hover:bg-muted/40"
        >
            {content}
        </a>
    );
}

export default function ResourcesSection({ resources = [], safeResourceUrl }) {
    if (resources.length === 0) {
        return (
            <EmptyState
                icon={Paperclip}
                title="No resources yet"
                description="Resources added by the coach will appear here."
            />
        );
    }

    return (
        <section aria-labelledby="lesson-resources-title" className="space-y-4">
            <div>
                <h3 id="lesson-resources-title" className="text-lg font-semibold text-foreground">
                    Resources
                </h3>
                <p className="text-sm text-muted-foreground">
                    Open links and files shared for this topic.
                </p>
            </div>

            <div className="grid gap-3">
                {resources.map((resource) => (
                    <ResourceCard
                        key={resource.id}
                        resource={resource}
                        safeUrl={safeResourceUrl(resource.url)}
                    />
                ))}
            </div>
        </section>
    );
}
