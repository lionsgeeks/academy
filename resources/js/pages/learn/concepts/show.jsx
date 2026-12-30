import { Head } from '@inertiajs/react';
import { useMemo, useState } from 'react';

import {
    LessonContent,
    LessonSidebar,
    SummaryPanel,
} from './components';

function getYouTubeEmbedUrl(input) {
    if (!input) return null;

    try {
        const url = new URL(input);
        const hostname = url.hostname.toLowerCase();
        const isYoutubeHost =
            hostname === 'youtube.com' ||
            hostname === 'www.youtube.com' ||
            hostname === 'm.youtube.com' ||
            hostname.endsWith('.youtube.com');
        const isShortHost = hostname === 'youtu.be' || hostname === 'www.youtu.be';
        let videoId = null;

        if (isYoutubeHost && url.pathname === '/watch') {
            videoId = url.searchParams.get('v');
        }

        if (isShortHost) {
            videoId = url.pathname.split('/').filter(Boolean)[0] ?? null;
        }

        if (isYoutubeHost && (url.pathname.startsWith('/embed/') || url.pathname.startsWith('/shorts/'))) {
            videoId = url.pathname.split('/').filter(Boolean)[1] ?? null;
        }

        if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
            return null;
        }

        return `https://www.youtube.com/embed/${videoId}`;
    } catch {
        return null;
    }
}

function safeResourceUrl(input) {
    if (!input) return null;

    if (input.startsWith('/storage/topic-resources/')) {
        return input.includes('..') || input.includes('\\') ? null : input;
    }

    if (input.startsWith('//') || input.startsWith('/')) {
        return null;
    }

    try {
        const url = new URL(input);

        if (url.protocol === 'http:' || url.protocol === 'https:') {
            return url.href;
        }
    } catch {
        return null;
    }

    return null;
}

export default function StudentConceptLesson({ course, concept, topics = [] }) {
    const [activeTopicId, setActiveTopicId] = useState(topics[0]?.id ?? null);
    const [activeTab, setActiveTab] = useState('lesson');
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const activeTopic = useMemo(
        () => topics.find((topic) => topic.id === activeTopicId) || topics[0] || null,
        [activeTopicId, topics]
    );

    const selectTopic = (topicId) => {
        setActiveTopicId(topicId);
        setActiveTab('lesson');
        setIsSidebarOpen(false);
    };

    return (
        <>
            <Head title={concept?.title || 'Lesson'} />

            <div className="min-h-[calc(100vh-4rem)] bg-background text-foreground">
                <div className="border-b border-border bg-card px-4 py-3 lg:hidden">
                    <button
                        type="button"
                        onClick={() => setIsSidebarOpen((open) => !open)}
                        className="inline-flex w-full items-center justify-center rounded-md border border-border bg-background px-3 py-2 text-sm font-semibold text-foreground transition hover:bg-muted"
                        aria-expanded={isSidebarOpen}
                        aria-controls="lesson-topics-sidebar"
                    >
                        {isSidebarOpen ? 'Hide topics' : 'Show topics'}
                    </button>
                </div>

                <div className="grid min-h-[calc(100vh-4rem)] grid-cols-1 lg:grid-cols-[18rem_minmax(0,1fr)_20rem]">
                    <LessonSidebar
                        topics={topics}
                        activeTopic={activeTopic}
                        isOpen={isSidebarOpen}
                        onSelectTopic={selectTopic}
                    />

                    <LessonContent
                        topic={activeTopic}
                        activeTab={activeTab}
                        onChangeTab={setActiveTab}
                        getYouTubeEmbedUrl={getYouTubeEmbedUrl}
                        safeResourceUrl={safeResourceUrl}
                    />

                    {activeTopic && (
                        <SummaryPanel concept={concept} topic={activeTopic} />
                    )}
                </div>
            </div>
        </>
    );
}
