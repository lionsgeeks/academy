import { BookOpen, Plus } from 'lucide-react';
import { TransText } from '@/components/TransText';
import { Button } from '@/components/ui/button';

export default function EmptyCourses({ onCreate, canManage = true }) {
    return (
        <div className="flex min-h-96 flex-col items-center justify-center px-6 text-center">
            <div className="mb-4 flex size-12 items-center justify-center rounded-lg bg-alpha text-black">
                {canManage ? (
                    <Plus className="size-5" />
                ) : (
                    <BookOpen className="size-5" />
                )}
            </div>
            <h3 className="text-base font-semibold text-foreground">
                <TransText
                    en="No courses yet"
                    fr="No courses yet"
                    ar="No courses yet"
                />
            </h3>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                <TransText
                    en={
                        canManage
                            ? 'Create the first course and it will show up here as a catalog item.'
                            : 'No courses have been published yet. Check back soon!'
                    }
                    fr={
                        canManage
                            ? 'Create the first course and it will show up here as a catalog item.'
                            : 'No courses have been published yet. Check back soon!'
                    }
                    ar={
                        canManage
                            ? 'Create the first course and it will show up here as a catalog item.'
                            : 'No courses have been published yet. Check back soon!'
                    }
                />
            </p>
            {canManage && (
                <Button
                    type="button"
                    className="mt-4 bg-alpha"
                    onClick={onCreate}
                >
                    <Plus />
                    <TransText
                        en="Create course"
                        fr="Create course"
                        ar="Create course"
                    />
                </Button>
            )}
        </div>
    );
}
