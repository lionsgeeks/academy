import { StudentTopNavbar } from '@/components/student-top-navbar';
import { cn } from '@/lib/utils';

export default function StudentHeaderLayout({
    children,
    fullBleed = false,
    contentClassName = '',
}) {
    return (
        <div className="flex min-h-screen w-full flex-col bg-background">
            <StudentTopNavbar />

            {fullBleed ? (
                <div
                    className={cn(
                        'flex flex-1 flex-col overflow-hidden',
                        contentClassName,
                    )}
                >
                    {children}
                </div>
            ) : (
                <main
                    className={cn(
                        'mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-6 md:px-6',
                        contentClassName,
                    )}
                >
                    {children}
                </main>
            )}
        </div>
    );
}
