import { BookOpen } from 'lucide-react';

import EmptyState from './EmptyState';

export default function TheorySection({ content }) {
    const hasTheory = Boolean(content?.trim());

    return (
        <section aria-labelledby="lesson-theory-title" className="space-y-3">
            <div>
                <h3 id="lesson-theory-title" className="text-lg font-semibold text-foreground">
                    Theory
                </h3>
                <p className="text-sm text-muted-foreground">
                    Read the key ideas and examples for this topic.
                </p>
            </div>

            {hasTheory ? (
                <article className="whitespace-pre-wrap rounded-lg border border-border bg-card p-6 text-sm leading-7 text-foreground shadow-sm md:text-base md:leading-8">
                    {content}
                </article>
            ) : (
                <EmptyState
                    icon={BookOpen}
                    title="No theory content"
                    description="The coach has not added written lesson content yet."
                />
            )}
        </section>
    );
}
