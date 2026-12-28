import { AlertTriangle, Trash2, X } from 'lucide-react';
import { TransText } from '@/components/TransText';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

export default function DeleteConceptModal({
    open,
    onOpenChange,
    concept,
    onConfirm,
    isDeleting = false,
}) {
    const conceptTitle = concept?.title || 'this concept';

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md rounded-2xl border border-border/80 bg-card p-6 shadow-2xl backdrop-blur-md">
                <DialogHeader className="flex flex-col items-center text-center">
                    {/* Visual Warning Icon Badge */}
                    <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-red-500/10 text-red-500 dark:bg-red-500/20">
                        <AlertTriangle className="size-6 text-red-500" />
                    </div>

                    <DialogTitle className="text-xl font-semibold text-foreground">
                        <TransText
                            en="Delete Concept"
                            fr="Delete Concept"
                            ar="Delete Concept"
                        />
                    </DialogTitle>

                    <DialogDescription className="mt-2 text-center text-sm leading-relaxed text-muted-foreground">
                        <TransText
                            en={`Are you sure you want to delete "${conceptTitle}"? This action cannot be undone and will remove it from the roadmap.`}
                            fr={`Are you sure you want to delete "${conceptTitle}"? This action cannot be undone and will remove it from the roadmap.`}
                            ar={`Are you sure you want to delete "${conceptTitle}"? This action cannot be undone and will remove it from the roadmap.`}
                        />
                    </DialogDescription>
                </DialogHeader>

                <DialogFooter className="mt-6 flex flex-col-reverse justify-end gap-2 sm:flex-row">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        className="rounded-xl border-border hover:bg-muted"
                        disabled={isDeleting}
                    >
                        <TransText en="Cancel" fr="Cancel" ar="Cancel" />
                    </Button>

                    <Button
                        type="button"
                        onClick={onConfirm}
                        disabled={isDeleting}
                        className="rounded-xl bg-red-500 font-medium text-white hover:bg-red-600 focus:ring-2 focus:ring-red-500/40"
                    >
                        <Trash2 className="size-4" />
                        <TransText
                            en="Delete Concept"
                            fr="Delete Concept"
                            ar="Delete Concept"
                        />
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
