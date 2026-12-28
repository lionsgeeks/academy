import { BookOpen, HelpCircle, NotebookPen, Paperclip, Wrench } from 'lucide-react';

import EmptyState from './EmptyState';
import ExercisePlaceholder from './ExercisePlaceholder';
import NotesSection from './NotesSection';
import QuizPlaceholder from './QuizPlaceholder';
import ResourcesSection from './ResourcesSection';
import TheorySection from './TheorySection';
import VideoSection from './VideoSection';

const tabs = [
    { id: 'lesson', label: 'Lesson', icon: BookOpen },
    { id: 'resources', label: 'Resources', icon: Paperclip },
    { id: 'notes', label: 'Notes', icon: NotebookPen },
    { id: 'quiz', label: 'Quiz', icon: HelpCircle },
    { id: 'exercise', label: 'Exercise', icon: Wrench },
];

function LessonTab({ topic, getYouTubeEmbedUrl }) {
    return (
        <div className="space-y-8">
            <VideoSection topic={topic} getYouTubeEmbedUrl={getYouTubeEmbedUrl} />
            <TheorySection content={topic?.lesson?.content} />
        </div>
    );
}

export default function LessonContent({
    topic,
    activeTab,
    onChangeTab,
    getYouTubeEmbedUrl,
    safeResourceUrl,
}) {
    if (!topic) {
        return (
            <main className="min-w-0 p-4 md:p-6">
                <EmptyState
                    icon={BookOpen}
                    title="No lesson topics"
                    description="This concept does not have student lesson content yet."
                />
            </main>
        );
    }

    const handleTabKeyDown = (event, tabId) => {
        const currentIndex = tabs.findIndex((tab) => tab.id === tabId);
        const lastIndex = tabs.length - 1;
        let nextIndex = currentIndex;

        if (event.key === 'ArrowRight') nextIndex = currentIndex === lastIndex ? 0 : currentIndex + 1;
        if (event.key === 'ArrowLeft') nextIndex = currentIndex === 0 ? lastIndex : currentIndex - 1;
        if (event.key === 'Home') nextIndex = 0;
        if (event.key === 'End') nextIndex = lastIndex;

        if (nextIndex === currentIndex) return;

        event.preventDefault();
        const nextTab = tabs[nextIndex];
        onChangeTab(nextTab.id);
        window.requestAnimationFrame(() => {
            document.getElementById(`lesson-tab-${nextTab.id}`)?.focus();
        });
    };

    return (
        <main className="min-w-0 overflow-y-auto p-4 md:p-6">
            <div className="mx-auto max-w-5xl">
                <header className="rounded-lg border border-border bg-card p-5 shadow-sm">
                    <p className="text-xs font-semibold uppercase text-alpha">
                        Current topic
                    </p>
                    <h2 className="mt-2 text-2xl font-semibold text-foreground">
                        {topic.title}
                    </h2>
                    {topic.description && (
                        <p className="mt-2 text-sm leading-6 text-muted-foreground">
                            {topic.description}
                        </p>
                    )}
                </header>

                <section className="mt-5 overflow-hidden rounded-lg border border-border bg-background shadow-sm">
                    <div
                        role="tablist"
                        aria-label="Lesson sections"
                        className="flex gap-1 overflow-x-auto border-b border-border bg-card p-2"
                    >
                        {tabs.map((tab) => {
                            const Icon = tab.icon;
                            const isActive = activeTab === tab.id;

                            return (
                                <button
                                    key={tab.id}
                                    id={`lesson-tab-${tab.id}`}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    aria-controls={`lesson-panel-${tab.id}`}
                                    tabIndex={isActive ? 0 : -1}
                                    onClick={() => onChangeTab(tab.id)}
                                    onKeyDown={(event) => handleTabKeyDown(event, tab.id)}
                                    className={`flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold transition ${
                                        isActive
                                            ? 'bg-alpha text-beta'
                                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                    }`}
                                >
                                    <Icon className="size-4" aria-hidden="true" />
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>

                    <div
                        id={`lesson-panel-${activeTab}`}
                        role="tabpanel"
                        aria-labelledby={`lesson-tab-${activeTab}`}
                        className="p-4 md:p-6"
                    >
                        {activeTab === 'lesson' && (
                            <LessonTab topic={topic} getYouTubeEmbedUrl={getYouTubeEmbedUrl} />
                        )}
                        {activeTab === 'resources' && (
                            <ResourcesSection
                                resources={topic.resources || []}
                                safeResourceUrl={safeResourceUrl}
                            />
                        )}
                        {activeTab === 'notes' && (
                            <NotesSection lesson={topic.lesson} />
                        )}
                        {activeTab === 'quiz' && (
                            <QuizPlaceholder count={topic.quizzes_count || 0} />
                        )}
                        {activeTab === 'exercise' && (
                            <ExercisePlaceholder count={topic.exercises_count || 0} />
                        )}
                    </div>
                </section>
            </div>
        </main>
    );
}
