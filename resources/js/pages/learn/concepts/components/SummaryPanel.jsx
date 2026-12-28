import { BookOpen, Clock3, HelpCircle, Paperclip, Wrench } from 'lucide-react';

function summaryValue(value, emptyLabel = 'None') {
    return value || value === 0 ? value : emptyLabel;
}

function SummaryCard({ icon: Icon, label, value }) {
    return (
        <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-medium uppercase text-muted-foreground">
                <Icon className="size-4 text-alpha" aria-hidden="true" />
                {label}
            </div>
            <p className="mt-2 text-sm font-semibold text-foreground">
                {value}
            </p>
        </div>
    );
}

export default function SummaryPanel({ concept, topic }) {
    const duration = topic?.lesson?.duration_minutes;
    const resourcesCount = topic?.resources?.length ?? 0;
    const quizzesCount = topic?.quizzes_count ?? 0;
    const exercisesCount = topic?.exercises_count ?? 0;

    return (
        <aside className="border-t border-border bg-background p-4 lg:sticky lg:top-6 lg:self-start lg:border-l lg:border-t-0 lg:p-5">
            <div className="rounded-lg border border-border bg-muted/30 p-4">
                <p className="text-xs font-semibold uppercase text-alpha">
                    Current concept
                </p>
                <h2 className="mt-2 text-base font-semibold text-foreground">
                    {concept?.title || 'Lesson'}
                </h2>
                <div className="mt-4">
                    <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                        <span>Learning progress</span>
                        <span>0%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <div className="h-full w-0 bg-alpha" aria-hidden="true" />
                    </div>
                </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <SummaryCard
                    icon={Clock3}
                    label="Duration"
                    value={duration || duration === 0 ? `${duration} min` : summaryValue(null)}
                />
                <SummaryCard
                    icon={Paperclip}
                    label="Resources"
                    value={resourcesCount}
                />
                <SummaryCard
                    icon={HelpCircle}
                    label="Quiz"
                    value={quizzesCount > 0 ? 'Available' : 'Unavailable'}
                />
                <SummaryCard
                    icon={Wrench}
                    label="Exercise"
                    value={exercisesCount > 0 ? 'Available' : 'Unavailable'}
                />
                <SummaryCard
                    icon={BookOpen}
                    label="Topic"
                    value={topic?.title || 'Untitled topic'}
                />
            </div>
        </aside>
    );
}
