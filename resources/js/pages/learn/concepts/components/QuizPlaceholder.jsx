import { CheckCircle2, ClipboardList } from 'lucide-react';

export default function QuizPlaceholder({ count = 0 }) {
    const available = count > 0;

    return (
        <section className="rounded-lg border border-border bg-card p-6 shadow-sm" aria-labelledby="lesson-quiz-title">
            <div className="flex items-start gap-4">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-alpha text-beta">
                    {available ? (
                        <CheckCircle2 className="size-5" aria-hidden="true" />
                    ) : (
                        <ClipboardList className="size-5" aria-hidden="true" />
                    )}
                </div>
                <div>
                    <h3 id="lesson-quiz-title" className="text-base font-semibold text-foreground">
                        {available
                            ? `${count} quiz${count === 1 ? '' : 'zes'} available soon`
                            : 'No quiz available'}
                    </h3>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        {available
                            ? 'The coach has added quiz content for this topic. Student quiz interaction will be connected later.'
                            : 'The coach has not added a quiz for this topic yet.'}
                    </p>
                </div>
            </div>
        </section>
    );
}
