import { usePage } from '@inertiajs/react';
import AppLayoutTemplate from '@/layouts/app/app-sidebar-layout';
import StudentHeaderLayout from '@/layouts/app/student-header-layout';
import { cn } from '@/lib/utils';

export default function AppLayout({
    breadcrumbs = [],
    children,
    contentClassName = '',
}) {
    const page = usePage();
    const roles = page.props?.auth?.roles ?? [];
    const isStaff = roles.includes('admin') || roles.includes('coach');
    const isStudentView = roles.includes('student') && !isStaff;

    if (isStudentView) {
        return (
            <StudentHeaderLayout contentClassName={contentClassName}>
                {children}
            </StudentHeaderLayout>
        );
    }

    return (
        <AppLayoutTemplate breadcrumbs={breadcrumbs}>
            <div
                className={cn(
                    'mx-auto my-6 h-full w-[96%] rounded-lg bg-light shadow-lg dark:bg-dark',
                    contentClassName,
                )}
            >
                {children}
            </div>
        </AppLayoutTemplate>
    );
}
