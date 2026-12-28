import { Eraser, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import ConceptIcon from '@/components/ConceptIcon';
import { Input } from '@/components/ui/input';
import {
    CONCEPT_ICON_CATEGORIES,
    CONCEPT_ICON_LIST,
    getConceptIconMeta,
    resolveConceptIconName,
} from '@/lib/conceptIcons';

export default function ConceptIconPicker({ value, type, onChange }) {
    const [open, setOpen] = useState(false);
    const [activeTab, setActiveTab] = useState('all');
    const [search, setSearch] = useState('');
    const [hoveredName, setHoveredName] = useState(null);
    const wrapperRef = useRef(null);
    const searchInputRef = useRef(null);

    const selectedName = resolveConceptIconName(value);
    const selectedMeta = getConceptIconMeta(selectedName, type);

    useEffect(() => {
        if (!open) {
            return undefined;
        }

        const frameId = window.requestAnimationFrame(() => {
            searchInputRef.current?.focus();
        });

        function handleMouseDown(event) {
            if (
                wrapperRef.current &&
                !wrapperRef.current.contains(event.target)
            ) {
                setOpen(false);
            }
        }

        function handleKeyDown(event) {
            if (event.key === 'Escape') {
                event.stopPropagation();
                setOpen(false);
            }
        }

        document.addEventListener('mousedown', handleMouseDown);
        document.addEventListener('keydown', handleKeyDown, true);

        return () => {
            window.cancelAnimationFrame(frameId);
            document.removeEventListener('mousedown', handleMouseDown);
            document.removeEventListener('keydown', handleKeyDown, true);
        };
    }, [open]);

    const visibleGroups = useMemo(() => {
        const query = search.trim().toLowerCase();

        return CONCEPT_ICON_CATEGORIES.filter(
            (category) => activeTab === 'all' || category.id === activeTab,
        )
            .map((category) => ({
                ...category,
                icons: category.icons.filter((item) => {
                    if (!query) {
                        return true;
                    }

                    return (
                        item.name.toLowerCase().includes(query) ||
                        category.label.toLowerCase().includes(query)
                    );
                }),
            }))
            .filter((category) => category.icons.length > 0);
    }, [activeTab, search]);

    const selectIcon = (iconName) => {
        onChange(iconName);
        setOpen(false);
    };

    const clearIcon = (event) => {
        if (event) {
            event.stopPropagation();
        }

        onChange('');
        setHoveredName(null);
        setOpen(false);
    };

    const totalCount = CONCEPT_ICON_LIST.length;

    return (
        <div ref={wrapperRef} className="relative">
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-expanded={open}
                aria-haspopup="dialog"
                aria-label={
                    selectedName
                        ? `Selected icon: ${selectedName}. Click to change`
                        : 'Choose concept icon'
                }
                title={selectedName ? `Icon: ${selectedName}` : 'Choose icon'}
                className={`flex size-9 cursor-pointer items-center justify-center rounded-md border bg-white shadow-xs transition-[box-shadow,border-color] outline-none hover:border-alpha/70 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-zinc-900 ${
                    open
                        ? 'border-alpha ring-2 ring-alpha/25'
                        : selectedName
                          ? selectedMeta.activeTileClass
                          : 'border-input dark:border-zinc-700/80'
                }`}
            >
                <ConceptIcon
                    icon={selectedName}
                    type={type}
                    className="size-4.5"
                    strokeWidth={2}
                />
            </button>

            {open && (
                <div
                    role="dialog"
                    aria-label="Choose a Media or Coding icon"
                    className="absolute top-full right-0 z-50 mt-2 w-[296px] overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-[0_20px_50px_rgba(0,0,0,0.3)] sm:w-[348px]"
                >
                    <div className="h-[2px] w-full bg-[linear-gradient(90deg,var(--color-alpha),transparent_72%)]" />

                    {/* Compact Search + Category Filter Tabs */}
                    <div className="space-y-2 border-b border-border/70 p-3">
                        <div className="relative">
                            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                ref={searchInputRef}
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search Media or Coding icons..."
                                className="h-8 rounded-lg pr-7 pl-8 text-xs"
                                aria-label="Search icons"
                            />
                            {search && (
                                <button
                                    type="button"
                                    onClick={() => setSearch('')}
                                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                                    aria-label="Clear icon search"
                                >
                                    <X className="size-3.5" />
                                </button>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1">
                            <TabButton
                                active={activeTab === 'all'}
                                onClick={() => setActiveTab('all')}
                            >
                                All ({totalCount})
                            </TabButton>
                            {CONCEPT_ICON_CATEGORIES.map((category) => (
                                <TabButton
                                    key={category.id}
                                    active={activeTab === category.id}
                                    dotClass={category.dotClass}
                                    onClick={() => setActiveTab(category.id)}
                                >
                                    {category.label} ({category.icons.length})
                                </TabButton>
                            ))}
                        </div>
                    </div>

                    {/* Grouped Icon Tiles */}
                    <div className="max-h-56 space-y-3 overflow-y-auto p-3">
                        {visibleGroups.length === 0 ? (
                            <p className="py-5 text-center text-xs text-muted-foreground">
                                No icons match &ldquo;{search}&rdquo;.
                            </p>
                        ) : (
                            visibleGroups.map((group) => (
                                <div key={group.id} className="space-y-1.5">
                                    <div className="flex items-center justify-between px-0.5">
                                        <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                                            <span
                                                className={`size-1.5 rounded-full ${group.dotClass}`}
                                            />
                                            {group.label}
                                        </span>
                                        <span className="text-[10px] text-muted-foreground tabular-nums">
                                            {group.icons.length}
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-6">
                                        {group.icons.map((item) => {
                                            const Icon = item.component;
                                            const isSelected =
                                                selectedName === item.name;

                                            return (
                                                <button
                                                    key={item.name}
                                                    type="button"
                                                    onClick={() =>
                                                        selectIcon(item.name)
                                                    }
                                                    onMouseEnter={() =>
                                                        setHoveredName(
                                                            item.name,
                                                        )
                                                    }
                                                    onMouseLeave={() =>
                                                        setHoveredName(null)
                                                    }
                                                    title={item.name}
                                                    aria-label={item.name}
                                                    aria-pressed={isSelected}
                                                    className={`flex h-10 cursor-pointer items-center justify-center rounded-lg border transition-all duration-150 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-alpha focus-visible:outline-none ${
                                                        isSelected
                                                            ? item.activeTileClass
                                                            : 'border-zinc-200/90 bg-white hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700 dark:hover:bg-zinc-800/80'
                                                    }`}
                                                >
                                                    <Icon
                                                        className={`size-4.5 ${item.iconClass}`}
                                                        strokeWidth={2}
                                                    />
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Footer: Hovered/Selected Label + Clear / None */}
                    <div className="flex items-center justify-between gap-2 border-t border-border/70 bg-muted/30 px-3 py-2">
                        <span className="truncate text-[11px] font-medium text-muted-foreground">
                            {hoveredName ? (
                                <span className="text-foreground">
                                    {hoveredName}
                                </span>
                            ) : selectedName ? (
                                <>
                                    Selected:{' '}
                                    <span className="text-foreground">
                                        {selectedName}
                                    </span>
                                </>
                            ) : (
                                'Default icon (None)'
                            )}
                        </span>

                        <button
                            type="button"
                            onClick={clearIcon}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                            <Eraser className="size-3" />
                            Clear / None
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

function TabButton({ active, dotClass, onClick, children }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                active
                    ? 'border-alpha/60 bg-alpha/15 text-amber-700 dark:text-alpha'
                    : 'border-border/60 bg-background/40 text-muted-foreground hover:bg-muted/60 hover:text-foreground'
            }`}
        >
            {dotClass && (
                <span className={`size-1.5 rounded-full ${dotClass}`} />
            )}
            {children}
        </button>
    );
}
