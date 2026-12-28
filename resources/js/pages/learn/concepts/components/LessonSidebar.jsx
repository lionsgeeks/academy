import { CheckCircle2, List } from 'lucide-react';

export default function LessonSidebar({ topics = [], activeTopic, isOpen, onSelectTopic }) {
    return (
        <aside
            id="lesson-topics-sidebar"
            className={`${isOpen ? 'block' : 'hidden'} border-b border-border bg-card lg:block lg:border-b-0 lg:border-r`}
        >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <div className="flex items-center gap-2">
                    <List className="size-4 text-alpha" aria-hidden="true" />
                    <h2 className="text-sm font-semibold text-foreground">
                        Topics
                    </h2>
                </div>
                <span className="rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                    {topics.length}
                </span>
            </div>

            <div className="max-h-80 space-y-2 overflow-y-auto p-3 lg:max-h-[calc(100vh-12rem)]">
                {topics.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-border bg-muted/30 p-4 text-sm text-muted-foreground">
                        No topics available.
                    </p>
                ) : (
                    topics.map((topic, index) => {
                        const isActive = activeTopic?.id === topic.id;

                        return (
                            <button
                                key={topic.id}
                                type="button"
                                onClick={() => onSelectTopic(topic.id)}
                                aria-current={isActive ? 'page' : undefined}
                                aria-label={`Open topic ${index + 1}: ${topic.title || 'Untitled topic'}`}
                                className={`group flex w-full items-start gap-3 rounded-lg border px-3 py-3 text-left transition ${
                                    isActive
                                        ? 'border-alpha bg-alpha text-beta shadow-sm'
                                        : 'border-border bg-background text-foreground hover:border-alpha/60 hover:bg-muted'
                                }`}
                            >
                                <span className={`flex size-8 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                                    isActive ? 'bg-beta text-alpha' : 'bg-muted text-muted-foreground group-hover:text-foreground'
                                }`}>
                                    {index + 1}
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-sm font-semibold">
                                        {topic.title || 'Untitled topic'}
                                    </span>
                                    {topic.description && (
                                        <span className={`mt-1 line-clamp-2 block text-xs ${
                                            isActive ? 'text-beta/70' : 'text-muted-foreground'
                                        }`}>
                                            {topic.description}
                                        </span>
                                    )}
                                    <span className={`mt-2 inline-flex items-center gap-1 text-xs ${
                                        isActive ? 'text-beta/70' : 'text-muted-foreground'
                                    }`}>
                                        <CheckCircle2 className="size-3.5" aria-hidden="true" />
                                        Not completed
                                    </span>
                                </span>
                            </button>
                        );
                    })
                )}
            </div>
        </aside>
    );
}
