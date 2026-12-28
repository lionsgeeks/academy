import {
    CalendarCheck2,
    CalendarClock,
    Plus,
    Save,
    Sparkles,
    X,
} from 'lucide-react';
import ConceptIcon from '@/components/ConceptIcon';
import InputError from '@/components/input-error';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import ConceptIconPicker from './ConceptIconPicker';
import {
    DESC_MAX,
    ICON_MAX,
    NAME_MAX,
    QUICK_TYPES,
    TYPE_MAX,
    isNearLimit,
} from './conceptHelpers';

export default function ConceptModal({
    course,
    open,
    onOpenChange,
    form,
    onSubmit,
    isEditing = false,
}) {
    const data = form?.data ?? {
        title: '',
        icon: '',
        description: '',
        type: '',
        required_xp: 0,
        is_released: false,
    };
    const errors = form?.errors ?? {};
    const processing = Boolean(form?.processing);

    const setField = (field, value) => {
        form?.setData(field, value);
    };

    const isOverLimit =
        data.title.length > NAME_MAX ||
        (data.icon?.length ?? 0) > ICON_MAX ||
        data.description.length > DESC_MAX ||
        data.type.length > TYPE_MAX;

    const isDisabled = !data.title.trim() || isOverLimit || processing;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="p-0 sm:max-w-lg">
                {/* Brand top accent */}
                <div className="h-[2px] w-full bg-[linear-gradient(90deg,var(--color-alpha),transparent_72%)]" />

                <div className="p-5">
                    <DialogHeader className="space-y-1 border-b border-border/60 pb-3">
                        <div className="flex items-center gap-3">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-zinc-200/90 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
                                <ConceptIcon
                                    icon={data.icon}
                                    type={data.type}
                                    className="size-4.5"
                                />
                            </div>
                            <div className="min-w-0">
                                <DialogTitle className="text-base">
                                    {isEditing ? (
                                        <TransText
                                            en="Edit Concept"
                                            fr="Edit Concept"
                                            ar="Edit Concept"
                                        />
                                    ) : (
                                        <TransText
                                            en="Add Concept"
                                            fr="Add Concept"
                                            ar="Add Concept"
                                        />
                                    )}
                                </DialogTitle>
                                <DialogDescription className="truncate text-xs">
                                    {course?.title ? `${course.title} · ` : ''}
                                    {isEditing ? (
                                        <TransText
                                            en="Update concept details and icon."
                                            fr="Update concept details and icon."
                                            ar="Update concept details and icon."
                                        />
                                    ) : (
                                        <TransText
                                            en="Add a new step to this roadmap."
                                            fr="Add a new step to this roadmap."
                                            ar="Add a new step to this roadmap."
                                        />
                                    )}
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>

                    <form onSubmit={onSubmit} className="mt-4 space-y-3">
                        {/* Title + compact square Icon trigger on same row */}
                        <div className="grid grid-cols-[1fr_auto] items-start gap-3">
                            <Field
                                label={
                                    <TransText
                                        en="Title"
                                        fr="Title"
                                        ar="Title"
                                    />
                                }
                                counter={
                                    <CharCounter
                                        current={data.title.length}
                                        max={NAME_MAX}
                                    />
                                }
                                error={errors.title}
                            >
                                <Input
                                    value={data.title}
                                    name="title"
                                    onChange={(e) =>
                                        setField('title', e.target.value)
                                    }
                                    placeholder="e.g. Introduction to JavaScript"
                                    className="h-9"
                                    required
                                />
                            </Field>

                            <Field
                                label={
                                    <TransText en="Icon" fr="Icon" ar="Icon" />
                                }
                                error={errors.icon || errors.emoji}
                            >
                                <ConceptIconPicker
                                    value={data.icon}
                                    type={data.type}
                                    onChange={(iconName) =>
                                        setField('icon', iconName)
                                    }
                                />
                            </Field>
                        </div>

                        {/* Compact 2-row Description */}
                        <Field
                            label={
                                <TransText
                                    en="Description"
                                    fr="Description"
                                    ar="Description"
                                />
                            }
                            counter={
                                <CharCounter
                                    current={data.description.length}
                                    max={DESC_MAX}
                                />
                            }
                            error={errors.description}
                        >
                            <textarea
                                rows={2}
                                value={data.description}
                                name="description"
                                onChange={(e) =>
                                    setField('description', e.target.value)
                                }
                                placeholder="Short summary of what this concept covers."
                                className="min-h-[60px] w-full resize-none rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                            />
                        </Field>

                        {/* Type input + quick type pills */}
                        <Field
                            label={<TransText en="Type" fr="Type" ar="Type" />}
                            counter={
                                <CharCounter
                                    current={data.type.length}
                                    max={TYPE_MAX}
                                />
                            }
                            error={errors.type}
                        >
                            <div className="space-y-1.5">
                                <Input
                                    value={data.type}
                                    name="type"
                                    onChange={(e) =>
                                        setField('type', e.target.value)
                                    }
                                    placeholder="e.g. theory, practice, project"
                                    className="h-9"
                                />
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap gap-1.5">
                                        {QUICK_TYPES.map((typeOption) => (
                                            <button
                                                key={typeOption}
                                                type="button"
                                                onClick={() =>
                                                    setField('type', typeOption)
                                                }
                                                className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize transition-colors ${
                                                    data.type.toLowerCase() ===
                                                    typeOption
                                                        ? 'border-alpha/60 bg-alpha/15 text-amber-700 dark:text-alpha'
                                                        : 'border-border/70 bg-background/60 text-muted-foreground hover:border-border hover:text-foreground'
                                                }`}
                                            >
                                                {typeOption}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </Field>

                        {/* Dynamic XP Requirement & Weekly Program Release */}
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <Field
                                label={
                                    <span className="inline-flex items-center gap-1">
                                        <Sparkles className="size-3 text-amber-600 dark:text-alpha" />
                                        Required XP from Previous Concept
                                    </span>
                                }
                                error={errors.required_xp}
                            >
                                <Input
                                    type="number"
                                    min={0}
                                    step={50}
                                    name="required_xp"
                                    value={data.required_xp ?? 0}
                                    onChange={(e) =>
                                        setField(
                                            'required_xp',
                                            Math.max(
                                                0,
                                                Number.parseInt(
                                                    e.target.value,
                                                    10,
                                                ) || 0,
                                            ),
                                        )
                                    }
                                    placeholder="0"
                                    className="h-9"
                                />
                            </Field>

                            <Field
                                label="Weekly Program Schedule"
                                error={errors.is_released}
                            >
                                <button
                                    type="button"
                                    onClick={() =>
                                        setField(
                                            'is_released',
                                            !Boolean(data.is_released),
                                        )
                                    }
                                    className={`flex h-9 w-full cursor-pointer items-center justify-between rounded-md border px-3 text-xs font-medium transition-colors ${
                                        data.is_released
                                            ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                                            : 'border-input bg-background/60 text-muted-foreground hover:border-border hover:text-foreground'
                                    }`}
                                >
                                    <span className="inline-flex items-center gap-1.5">
                                        {data.is_released ? (
                                            <>
                                                <CalendarCheck2 className="size-3.5" />
                                                Released in Weekly Program
                                            </>
                                        ) : (
                                            <>
                                                <CalendarClock className="size-3.5" />
                                                Schedule Locked
                                            </>
                                        )}
                                    </span>
                                    <span className="text-[10px] uppercase opacity-75">
                                        {data.is_released ? 'Open' : 'Gated'}
                                    </span>
                                </button>
                            </Field>
                        </div>

                        <DialogFooter className="gap-2 border-t border-border/60 pt-3 sm:justify-end">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="rounded-lg"
                                onClick={() => onOpenChange(false)}
                                disabled={processing}
                            >
                                <X className="size-3.5" />
                                <TransText
                                    en="Cancel"
                                    fr="Cancel"
                                    ar="Cancel"
                                />
                            </Button>
                            <Button
                                type="submit"
                                size="sm"
                                disabled={isDisabled}
                                className="gap-1.5 rounded-lg bg-alpha px-4 font-semibold"
                            >
                                {processing ? (
                                    <Spinner />
                                ) : isEditing ? (
                                    <Save className="size-3.5" />
                                ) : (
                                    <Plus className="size-3.5" />
                                )}
                                {isEditing ? (
                                    <TransText
                                        en="Save Changes"
                                        fr="Save Changes"
                                        ar="Save Changes"
                                    />
                                ) : (
                                    <TransText
                                        en="Create Concept"
                                        fr="Create Concept"
                                        ar="Create Concept"
                                    />
                                )}
                            </Button>
                        </DialogFooter>
                    </form>
                </div>
            </DialogContent>
        </Dialog>
    );
}

function CharCounter({ current, max }) {
    const atLimit = current >= max;
    const near = !atLimit && isNearLimit(current, max);

    return (
        <span
            className={`text-[11px] tabular-nums ${
                atLimit
                    ? 'text-error'
                    : near
                      ? 'text-amber-500'
                      : 'text-muted-foreground'
            }`}
        >
            {current}/{max}
        </span>
    );
}

function Field({ label, counter, error, children }) {
    return (
        <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
                <Label className="text-xs font-medium">{label}</Label>
                {counter}
            </div>
            {children}
            <InputError message={error} />
        </div>
    );
}
