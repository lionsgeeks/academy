import { motion } from 'framer-motion';
import { Compass, Plus, Sparkles } from 'lucide-react';
import { TransText } from '@/components/TransText';
import { Button } from '@/components/ui/button';

export default function EmptyConcepts({ onAdd, isStudentView = false }) {
    return (
        <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-2xl items-center justify-center px-6 py-12">
            <motion.div
                className="relative w-full overflow-hidden rounded-3xl border border-border/80 bg-card/90 p-8 text-center shadow-lg backdrop-blur-md sm:p-10"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            >
                {/* Top brand hairline */}
                <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[linear-gradient(90deg,transparent,var(--color-alpha),transparent)]" />

                {/* Mini connected path illustration */}
                <div
                    className="mx-auto mb-6 flex max-w-xs items-center justify-center gap-3"
                    aria-hidden="true"
                >
                    <motion.div
                        className="flex size-14 items-center justify-center rounded-full border-2 border-alpha bg-alpha/15 text-amber-700 shadow-[0_0_24px_rgba(255,200,1,0.22)] dark:text-alpha"
                        animate={{ scale: [1, 1.06, 1] }}
                        transition={{
                            duration: 2.6,
                            repeat: Infinity,
                            ease: 'easeInOut',
                        }}
                    >
                        <Compass className="size-6" />
                    </motion.div>

                    <div className="h-[2px] w-10 border-t-2 border-dashed border-alpha/45" />

                    <div className="flex size-11 items-center justify-center rounded-full border border-dashed border-border bg-muted/40 text-xs font-semibold text-muted-foreground">
                        02
                    </div>

                    <div className="h-[2px] w-10 border-t-2 border-dashed border-border" />

                    <div className="flex size-11 items-center justify-center rounded-full border border-dashed border-border bg-muted/30 text-xs font-semibold text-muted-foreground/70">
                        03
                    </div>
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-alpha/30 bg-alpha/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-amber-700 uppercase dark:text-alpha">
                    <Sparkles className="size-3" />
                    <TransText
                        en={isStudentView ? 'Course Roadmap' : 'Empty Roadmap'}
                        fr={isStudentView ? 'Course Roadmap' : 'Empty Roadmap'}
                        ar={isStudentView ? 'Course Roadmap' : 'Empty Roadmap'}
                    />
                </span>

                <h2 className="mt-4 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                    <TransText
                        en={
                            isStudentView
                                ? 'Concepts coming soon'
                                : 'Build your course learning path'
                        }
                        fr={
                            isStudentView
                                ? 'Concepts coming soon'
                                : 'Build your course learning path'
                        }
                        ar={
                            isStudentView
                                ? 'Concepts coming soon'
                                : 'Build your course learning path'
                        }
                    />
                </h2>

                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                    <TransText
                        en={
                            isStudentView
                                ? 'Your coach has not added any concepts to this course roadmap yet. Check back soon!'
                                : 'Concepts organize your course into clear, sequential milestones. Create your first concept to unlock the Concept Builder.'
                        }
                        fr={
                            isStudentView
                                ? 'Your coach has not added any concepts to this course roadmap yet. Check back soon!'
                                : 'Concepts organize your course into clear, sequential milestones. Create your first concept to unlock the Concept Builder.'
                        }
                        ar={
                            isStudentView
                                ? 'Your coach has not added any concepts to this course roadmap yet. Check back soon!'
                                : 'Concepts organize your course into clear, sequential milestones. Create your first concept to unlock the Concept Builder.'
                        }
                    />
                </p>

                {!isStudentView && (
                    <div className="mt-7 flex justify-center">
                        <Button
                            type="button"
                            size="lg"
                            className="gap-2 rounded-xl bg-alpha px-6 font-semibold shadow-sm"
                            onClick={onAdd}
                        >
                            <Plus className="size-4" />
                            <TransText
                                en="Create First Concept"
                                fr="Create First Concept"
                                ar="Create First Concept"
                            />
                        </Button>
                    </div>
                )}
            </motion.div>
        </div>
    );
}
