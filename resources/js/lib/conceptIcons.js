import {
    BookOpen,
    Box,
    Braces,
    Bug,
    Camera,
    Clapperboard,
    Code,
    Code2,
    Command,
    Cpu,
    Database,
    FileCode,
    Film,
    GitBranch,
    GitCommit,
    GitPullRequest,
    Globe,
    Headphones,
    Image,
    Layers,
    Mic,
    Music,
    Play,
    Podcast,
    Radio,
    Server,
    Share2,
    Sliders,
    Sparkles,
    Terminal,
    Tv,
    Video,
    Volume2,
    Workflow,
} from 'lucide-react';

const TONES = {
    coral: {
        iconClass: 'text-rose-500 dark:text-rose-400',
        surfaceClass:
            'border-border/80 bg-white dark:border-zinc-700/80 dark:bg-zinc-900',
        activeTileClass:
            'border-rose-500/70 bg-rose-500/10 ring-1 ring-rose-500/30',
    },
    amber: {
        iconClass: 'text-amber-500 dark:text-amber-400',
        surfaceClass:
            'border-border/80 bg-white dark:border-zinc-700/80 dark:bg-zinc-900',
        activeTileClass:
            'border-amber-500/70 bg-amber-500/10 ring-1 ring-amber-500/30',
    },
    orange: {
        iconClass: 'text-orange-500 dark:text-orange-400',
        surfaceClass:
            'border-border/80 bg-white dark:border-zinc-700/80 dark:bg-zinc-900',
        activeTileClass:
            'border-orange-500/70 bg-orange-500/10 ring-1 ring-orange-500/30',
    },
    violet: {
        iconClass: 'text-violet-500 dark:text-violet-400',
        surfaceClass:
            'border-border/80 bg-white dark:border-zinc-700/80 dark:bg-zinc-900',
        activeTileClass:
            'border-violet-500/70 bg-violet-500/10 ring-1 ring-violet-500/30',
    },
    sky: {
        iconClass: 'text-sky-500 dark:text-sky-400',
        surfaceClass:
            'border-border/80 bg-white dark:border-zinc-700/80 dark:bg-zinc-900',
        activeTileClass:
            'border-sky-500/70 bg-sky-500/10 ring-1 ring-sky-500/30',
    },
    cyan: {
        iconClass: 'text-cyan-500 dark:text-cyan-400',
        surfaceClass:
            'border-border/80 bg-white dark:border-zinc-700/80 dark:bg-zinc-900',
        activeTileClass:
            'border-cyan-500/70 bg-cyan-500/10 ring-1 ring-cyan-500/30',
    },
    emerald: {
        iconClass: 'text-emerald-500 dark:text-emerald-400',
        surfaceClass:
            'border-border/80 bg-white dark:border-zinc-700/80 dark:bg-zinc-900',
        activeTileClass:
            'border-emerald-500/70 bg-emerald-500/10 ring-1 ring-emerald-500/30',
    },
    indigo: {
        iconClass: 'text-indigo-500 dark:text-indigo-400',
        surfaceClass:
            'border-border/80 bg-white dark:border-zinc-700/80 dark:bg-zinc-900',
        activeTileClass:
            'border-indigo-500/70 bg-indigo-500/10 ring-1 ring-indigo-500/30',
    },
};

export const CONCEPT_ICON_CATEGORIES = [
    {
        id: 'media',
        label: 'Media',
        dotClass: 'bg-rose-500',
        icons: [
            { name: 'Video', component: Video, ...TONES.coral },
            { name: 'Play', component: Play, ...TONES.amber },
            { name: 'Film', component: Film, ...TONES.violet },
            { name: 'Clapperboard', component: Clapperboard, ...TONES.orange },
            { name: 'Image', component: Image, ...TONES.violet },
            { name: 'Camera', component: Camera, ...TONES.coral },
            { name: 'Mic', component: Mic, ...TONES.orange },
            { name: 'Headphones', component: Headphones, ...TONES.violet },
            { name: 'Music', component: Music, ...TONES.coral },
            { name: 'Volume2', component: Volume2, ...TONES.amber },
            { name: 'Radio', component: Radio, ...TONES.orange },
            { name: 'Tv', component: Tv, ...TONES.violet },
            { name: 'Podcast', component: Podcast, ...TONES.coral },
            { name: 'Share2', component: Share2, ...TONES.amber },
            { name: 'Sliders', component: Sliders, ...TONES.orange },
        ],
    },
    {
        id: 'coding',
        label: 'Coding',
        dotClass: 'bg-emerald-500',
        icons: [
            { name: 'Code', component: Code, ...TONES.sky },
            { name: 'Code2', component: Code2, ...TONES.cyan },
            { name: 'Terminal', component: Terminal, ...TONES.emerald },
            { name: 'Braces', component: Braces, ...TONES.indigo },
            { name: 'FileCode', component: FileCode, ...TONES.sky },
            { name: 'GitBranch', component: GitBranch, ...TONES.emerald },
            { name: 'GitCommit', component: GitCommit, ...TONES.cyan },
            {
                name: 'GitPullRequest',
                component: GitPullRequest,
                ...TONES.indigo,
            },
            { name: 'Database', component: Database, ...TONES.emerald },
            { name: 'Server', component: Server, ...TONES.indigo },
            { name: 'Cpu', component: Cpu, ...TONES.cyan },
            { name: 'Globe', component: Globe, ...TONES.sky },
            { name: 'Layers', component: Layers, ...TONES.indigo },
            { name: 'Bug', component: Bug, ...TONES.emerald },
            { name: 'Command', component: Command, ...TONES.cyan },
            { name: 'Workflow', component: Workflow, ...TONES.sky },
            { name: 'Box', component: Box, ...TONES.indigo },
        ],
    },
];

export const CONCEPT_ICON_META_MAP = Object.fromEntries(
    CONCEPT_ICON_CATEGORIES.flatMap((category) =>
        category.icons.map((item) => [
            item.name,
            {
                ...item,
                category: category.id,
                categoryLabel: category.label,
            },
        ]),
    ),
);

export const CONCEPT_ICON_MAP = Object.fromEntries(
    Object.entries(CONCEPT_ICON_META_MAP).map(([name, item]) => [
        name,
        item.component,
    ]),
);

export const CONCEPT_ICON_LIST = CONCEPT_ICON_CATEGORIES.flatMap((category) =>
    category.icons.map((item) => ({
        ...item,
        category: category.id,
        categoryLabel: category.label,
    })),
);

export function resolveConceptIconName(value) {
    const key = String(value ?? '').trim();

    return key && CONCEPT_ICON_META_MAP[key] ? key : null;
}

export function getRandomConceptIconName() {
    const index = Math.floor(Math.random() * CONCEPT_ICON_LIST.length);

    return CONCEPT_ICON_LIST[index]?.name ?? 'Code2';
}

export function getFallbackConceptMeta(type) {
    const normalized = String(type ?? '')
        .trim()
        .toLowerCase();

    if (normalized === 'practice' || normalized === 'exercise') {
        return { component: Layers, ...TONES.emerald };
    }

    if (normalized === 'project' || normalized === 'capstone') {
        return { component: Sparkles, ...TONES.amber };
    }

    if (normalized === 'workshop' || normalized === 'lab') {
        return { component: Code2, ...TONES.indigo };
    }

    if (normalized === 'theory' || normalized === 'reading') {
        return { component: BookOpen, ...TONES.sky };
    }

    return { component: BookOpen, ...TONES.amber };
}

export function getConceptIconMeta(icon, type) {
    const resolvedName = resolveConceptIconName(icon);

    if (resolvedName) {
        return {
            name: resolvedName,
            ...CONCEPT_ICON_META_MAP[resolvedName],
        };
    }

    return {
        name: null,
        ...getFallbackConceptMeta(type),
    };
}
