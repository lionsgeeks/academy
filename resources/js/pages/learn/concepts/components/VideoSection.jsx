import { PlayCircle } from 'lucide-react';

import EmptyState from './EmptyState';

export default function VideoSection({ topic, getYouTubeEmbedUrl }) {
    const embedUrl = getYouTubeEmbedUrl(topic?.lesson?.content_url);

    return (
        <section aria-labelledby="lesson-video-title" className="space-y-3">
            <div>
                <h3 id="lesson-video-title" className="text-lg font-semibold text-foreground">
                    Video
                </h3>
                <p className="text-sm text-muted-foreground">
                    Watch the lesson recording from your coach.
                </p>
            </div>

            {embedUrl ? (
                <div className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
                    <div className="aspect-video bg-muted">
                        <iframe
                            src={embedUrl}
                            title={topic?.title || 'Lesson video'}
                            className="h-full w-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowFullScreen
                        />
                    </div>
                </div>
            ) : (
                <EmptyState
                    icon={PlayCircle}
                    title="No video for this lesson"
                    description="The coach has not added a YouTube video yet."
                />
            )}
        </section>
    );
}
