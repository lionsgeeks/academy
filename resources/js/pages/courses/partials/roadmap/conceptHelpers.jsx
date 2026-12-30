import {
    // Media, Video & Audio
    Camera,
    Video,
    Film,
    Clapperboard,
    Image,
    Mic,
    Headphones,
    Volume2,
    Radio,
    Music,
    Play,
    PlayCircle,
    Tv,
    MonitorPlay,
    Presentation,
    Podcast,
    Disc,

    // Design, UI & Creative
    Palette,
    Brush,
    PenTool,
    Figma,
    Layers,
    Layout,
    Component,
    Crop,
    Wand2,
    Eye,
    Shapes,

    // Coding & Developer Tools
    Code2,
    Terminal,
    Braces,
    Binary,
    Cpu,
    CircuitBoard,
    FileCode2,
    Database,
    Server,
    GitBranch,
    GitPullRequest,
    Bug,
    Cloud,
    ShieldCheck,
    Key,
    SquareTerminal,
    Boxes,
    Workflow,
    Globe,
    Zap,
    Laptop,

    // Learning, Science & Academics
    GraduationCap,
    BookOpen,
    Library,
    BrainCircuit,
    Atom,
    FlaskConical,
    Dna,
    Microscope,
    Calculator,
    Lightbulb,
    Compass,
    Telescope,

    // Business, Analytics & Growth
    BarChart3,
    LineChart,
    PieChart,
    TrendingUp,
    Target,
    Briefcase,
    Kanban,
    Clock,
    Coins,
    Rocket,

    // Gamification, Achievement & Badges
    Trophy,
    Award,
    Medal,
    Crown,
    Sparkles,
    Flame,
    Star,
    Gem,
    Flag,
    CheckCircle2,
} from 'lucide-react';

export const ICON_MAP = {
    // Media, Video & Audio
    camera: Camera,
    video: Video,
    film: Film,
    clapperboard: Clapperboard,
    image: Image,
    mic: Mic,
    headphones: Headphones,
    volume: Volume2,
    radio: Radio,
    music: Music,
    play: Play,
    playcircle: PlayCircle,
    tv: Tv,
    monitorplay: MonitorPlay,
    presentation: Presentation,
    podcast: Podcast,
    disc: Disc,

    // Design, UI & Creative
    palette: Palette,
    brush: Brush,
    pentool: PenTool,
    figma: Figma,
    layers: Layers,
    layout: Layout,
    component: Component,
    crop: Crop,
    wand: Wand2,
    eye: Eye,
    shapes: Shapes,

    // Coding & Developer Tools
    code: Code2,
    terminal: Terminal,
    braces: Braces,
    binary: Binary,
    cpu: Cpu,
    circuit: CircuitBoard,
    filecode: FileCode2,
    database: Database,
    server: Server,
    gitbranch: GitBranch,
    gitpullrequest: GitPullRequest,
    bug: Bug,
    cloud: Cloud,
    shieldcheck: ShieldCheck,
    key: Key,
    terminalsquare: SquareTerminal,
    boxes: Boxes,
    workflow: Workflow,
    globe: Globe,
    zap: Zap,
    laptop: Laptop,

    // Learning, Science & Academics
    graduationcap: GraduationCap,
    book: BookOpen,
    library: Library,
    brain: BrainCircuit,
    atom: Atom,
    flask: FlaskConical,
    dna: Dna,
    microscope: Microscope,
    calculator: Calculator,
    lightbulb: Lightbulb,
    compass: Compass,
    telescope: Telescope,

    // Business, Analytics & Growth
    barchart: BarChart3,
    linechart: LineChart,
    piechart: PieChart,
    trendingup: TrendingUp,
    target: Target,
    briefcase: Briefcase,
    kanban: Kanban,
    clock: Clock,
    coins: Coins,
    rocket: Rocket,

    // Gamification, Achievement & Badges
    trophy: Trophy,
    award: Award,
    medal: Medal,
    crown: Crown,
    sparkles: Sparkles,
    flame: Flame,
    star: Star,
    gem: Gem,
    flag: Flag,
    checkcircle: CheckCircle2,
};

export const ICON_KEYS = Object.keys(ICON_MAP);

export function getRandomIconKey() {
    const randomIndex = Math.floor(Math.random() * ICON_KEYS.length);
    return ICON_KEYS[randomIndex];
}

export function getConceptIconComponent(iconKey, concept, index = 0) {
    if (iconKey && ICON_MAP[iconKey]) {
        return ICON_MAP[iconKey];
    }

    // Heuristic lookup if iconKey is not specified or custom
    const title = (concept?.title || '').toLowerCase();
    const type = (concept?.type || '').toLowerCase();

    if (title.includes('code') || title.includes('script') || type.includes('code')) return Code2;
    if (title.includes('ai') || title.includes('logic') || title.includes('alg')) return BrainCircuit;
    if (title.includes('build') || title.includes('terminal') || title.includes('app')) return Terminal;
    if (title.includes('system') || title.includes('core') || title.includes('tech')) return Cpu;
    if (title.includes('data') || title.includes('binary')) return Binary;
    if (title.includes('design') || title.includes('layout') || title.includes('ui')) return Palette;
    if (title.includes('target') || title.includes('goal')) return Target;
    if (title.includes('camera') || title.includes('photo')) return Camera;
    if (title.includes('mic') || title.includes('audio') || title.includes('podcast')) return Mic;
    if (title.includes('video') || title.includes('movie') || title.includes('film')) return Video;
    if (title.includes('listen') || title.includes('music') || title.includes('headphones')) return Headphones;
    if (title.includes('play') || title.includes('watch') || title.includes('player')) return PlayCircle;
    if (title.includes('image') || title.includes('gallery') || title.includes('picture')) return Image;
    if (title.includes('science') || title.includes('lab') || title.includes('experiment')) return FlaskConical;
    if (title.includes('math') || title.includes('calc')) return Calculator;
    if (title.includes('chart') || title.includes('analytics') || title.includes('stat')) return BarChart3;
    if (title.includes('award') || title.includes('trophy') || title.includes('quiz')) return Trophy;

    const fallbackList = Object.values(ICON_MAP);
    return fallbackList[index % fallbackList.length];
}

export const emptyConceptForm = {
    title: '',
    icon: '',
    description: '',
    type: '',
    is_unlocked: false,
    is_released: true,
    required_xp: 0,
};

export const NAME_MAX = 50;
export const ICON_MAX = 50;
export const DESC_MAX = 500;
export const TYPE_MAX = 30;

export const QUICK_TYPES = ['theory', 'practice', 'project', 'workshop'];

export const CANVAS_WIDTH = 560;
export const NODE_RADIUS = 33;
export const VERTICAL_STEP = 175;
export const TOP_PADDING = 130;
export const BOTTOM_PADDING = 220;
export const MIN_CANVAS_WIDTH = 280;

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

export function getLaneCount(canvasWidth) {
    if (canvasWidth >= 1180) {
        return 4;
    }

    if (canvasWidth >= 760) {
        return 3;
    }

    return 2;
}

export function getNodePosition(index, canvasWidth = CANVAS_WIDTH) {
    const width = Math.max(canvasWidth, MIN_CANVAS_WIDTH);
    const lanes = getLaneCount(width);
    const edgePadding =
        width < 480
            ? clamp(width * 0.18, 60, 120)
            : clamp(width * 0.16, 120, 260);
    const row = Math.floor(index / lanes);
    const column = index % lanes;
    const laneIndex = row % 2 === 0 ? column : lanes - 1 - column;
    const usableWidth = width - edgePadding * 2;
    const laneGap = lanes > 1 ? usableWidth / (lanes - 1) : 0;
    const verticalWave = [0, 46, 12, 54];

    return {
        x: edgePadding + laneIndex * laneGap,
        y:
            TOP_PADDING +
            row * VERTICAL_STEP +
            verticalWave[column % verticalWave.length],
    };
}

export function getCanvasHeight(
    count,
    canvasWidth = CANVAS_WIDTH,
    includeAddSlot = true,
) {
    const nodes = includeAddSlot ? count + 1 : Math.max(count, 1);
    const lanes = getLaneCount(Math.max(canvasWidth, MIN_CANVAS_WIDTH));
    const rows = Math.max(1, Math.ceil(nodes / lanes));

    return TOP_PADDING + rows * VERTICAL_STEP + BOTTOM_PADDING;
}

export function isNearLimit(current, max) {
    return current / max > 0.8;
}

export function formatStepNumber(index) {
    return String(index + 1).padStart(2, '0');
}

export function formatWeekDateRange(startsAt, endsAt) {
    if (!startsAt && !endsAt) {
        return null;
    }

    const formatOne = (value) => {
        if (!value) return null;
        const parsed = new Date(`${value}T00:00:00`);
        if (Number.isNaN(parsed.getTime())) return value;
        return parsed.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
        });
    };

    const startLabel = formatOne(startsAt);
    const endLabel = formatOne(endsAt);

    if (startLabel && endLabel) {
        return startLabel === endLabel
            ? startLabel
            : `${startLabel} – ${endLabel}`;
    }

    return startLabel || endLabel;
}

export function conceptTypeStyles(type) {
    const normalized = String(type ?? '')
        .trim()
        .toLowerCase();

    if (normalized === 'theory' || normalized === 'reading') {
        return 'border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400';
    }

    if (normalized === 'practice' || normalized === 'exercise') {
        return 'border-good/35 bg-good/10 text-good';
    }

    if (normalized === 'project' || normalized === 'capstone') {
        return 'border-alpha/40 bg-alpha/12 text-amber-700 dark:text-alpha';
    }

    if (normalized === 'workshop' || normalized === 'lab') {
        return 'border-violet-500/30 bg-violet-500/10 text-violet-600 dark:text-violet-400';
    }

    return 'border-border bg-muted/60 text-muted-foreground';
}

export function studentConceptStatusMeta(status) {
    const normalized = String(status ?? '')
        .trim()
        .toLowerCase();

    if (normalized === 'completed') {
        return {
            label: 'Completed',
            className:
                'border-amber-500/40 bg-amber-500/12 text-amber-700 dark:border-alpha/40 dark:bg-alpha/15 dark:text-alpha',
            dotClassName: 'bg-amber-500 dark:bg-alpha',
        };
    }

    if (normalized === 'current') {
        return {
            label: 'Current',
            className:
                'border-amber-500/50 bg-amber-500/15 text-amber-800 dark:border-alpha/50 dark:bg-alpha/18 dark:text-alpha',
            dotClassName: 'bg-amber-500 animate-pulse',
        };
    }

    if (normalized === 'schedule_locked') {
        return {
            label: 'Program Lock',
            className:
                'border-zinc-300 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400',
            dotClassName: 'bg-zinc-400 dark:bg-zinc-500',
        };
    }

    if (normalized === 'xp_locked') {
        return {
            label: 'XP Locked',
            className:
                'border-amber-400/35 bg-amber-500/10 text-amber-700 dark:border-alpha/35 dark:bg-alpha/10 dark:text-alpha',
            dotClassName: 'bg-amber-500/70',
        };
    }

    return {
        label: 'Locked',
        className:
            'border-gray-300 bg-gray-100 text-gray-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-400',
        dotClassName: 'bg-gray-400 dark:bg-zinc-500',
    };
}

export function conceptStatusMeta(concept) {
    const explicitStatus = String(concept?.status ?? '')
        .trim()
        .toLowerCase();

    if (explicitStatus === 'published' || explicitStatus === 'assigned') {
        return {
            label: 'Published',
            className: 'border-good/35 bg-good/10 text-good',
            dotClassName: 'bg-good',
        };
    }

    if (explicitStatus === 'draft') {
        return {
            label: 'Draft',
            className:
                'border-alpha/40 bg-alpha/12 text-amber-700 dark:text-alpha',
            dotClassName: 'bg-alpha',
        };
    }

    const topicsCount = Number(concept?.topics_count ?? 0);

    if (topicsCount > 0) {
        return {
            label: 'Ready',
            className: 'border-good/35 bg-good/10 text-good',
            dotClassName: 'bg-good',
        };
    }

    return {
        label: 'Draft',
        className: 'border-alpha/40 bg-alpha/12 text-amber-700 dark:text-alpha',
        dotClassName: 'bg-alpha',
    };
}

export function formatShortDate(dateStr) {
    if (!dateStr) {
        return null;
    }

    const date = new Date(dateStr);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
}
