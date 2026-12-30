import { Link, usePage } from '@inertiajs/react';
import {
    BookOpen,
    ChevronsUpDown,
    Flame,
    LayoutDashboard,
    Menu,
    Moon,
    Sparkles,
    Sun,
} from 'lucide-react';
import { GlobalSearch } from '@/components/global-search';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { UserMenuContent } from '@/components/user-menu-content';
import { useAppearance } from '@/hooks/use-appearance';
import { useInitials } from '@/hooks/use-initials';
import { cn, toUrl } from '@/lib/utils';
import { dashboard as dashboardRoute } from '@/routes';
import { index as coursesRoute } from '@/routes/courses';

const logoSrc = '/assets/images/logolionsgeek.png';

const studentTabs = [
    {
        label: 'Learning Hub',
        href: dashboardRoute(),
        icon: LayoutDashboard,
        matchPrefixes: ['/dashboard', '/student/dashboard'],
    },
    {
        label: 'My Courses',
        href: coursesRoute(),
        icon: BookOpen,
        matchPrefixes: ['/courses', '/student/courses'],
    },
];

export function StudentTopNavbar() {
    const page = usePage();
    const { auth, studentMomentum } = page.props;
    const currentUrl = page.url || '/';
    const user = auth?.user ?? { name: 'Student', email: '', avatar: '' };
    const getInitials = useInitials();
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const nextAppearance = resolvedAppearance === 'dark' ? 'light' : 'dark';
    const ThemeIcon = resolvedAppearance === 'dark' ? Sun : Moon;

    const completedConcepts = studentMomentum?.completed_concepts ?? 0;
    const totalConcepts = studentMomentum?.total_concepts ?? 0;
    const overallProgress = studentMomentum?.overall_progress ?? 0;

    return (
        <header className="sticky top-0 z-40 border-b border-border/70 bg-card/85 backdrop-blur-md">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-[linear-gradient(90deg,var(--color-alpha),rgba(16,185,129,0.7),transparent_85%)]" />

            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 md:px-6">
                {/* Left: Mobile Menu + Brand + Pill Tabs */}
                <div className="flex items-center gap-3 md:gap-5">
                    <div className="md:hidden">
                        <Sheet>
                            <SheetTrigger asChild>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="size-9 rounded-xl"
                                    aria-label="Open student navigation"
                                >
                                    <Menu className="size-5" />
                                </Button>
                            </SheetTrigger>
                            <SheetContent side="left" className="w-68 p-5">
                                <SheetHeader className="border-b border-border pb-4 text-left">
                                    <SheetTitle className="flex items-center gap-2.5 text-base">
                                        <img
                                            src={logoSrc}
                                            alt="duo/academy"
                                            className="size-7 rounded-lg object-cover"
                                        />
                                        <span>duo/academy</span>
                                    </SheetTitle>
                                </SheetHeader>
                                <nav className="mt-5 flex flex-col gap-2">
                                    {studentTabs.map((tab) => {
                                        const href = toUrl(tab.href);
                                        const isActive = tab.matchPrefixes.some(
                                            (prefix) =>
                                                currentUrl.startsWith(prefix),
                                        );

                                        return (
                                            <Link
                                                key={tab.label}
                                                href={href}
                                                className={cn(
                                                    'flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors',
                                                    isActive
                                                        ? 'bg-alpha/18 text-amber-800 dark:text-alpha'
                                                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                                                )}
                                            >
                                                <tab.icon className="size-4" />
                                                {tab.label}
                                            </Link>
                                        );
                                    })}
                                </nav>
                            </SheetContent>
                        </Sheet>
                    </div>

                    <Link
                        href={toUrl(dashboardRoute())}
                        className="flex items-center gap-2.5 rounded-xl pr-1 transition-opacity hover:opacity-90"
                    >
                        <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-alpha/60 bg-alpha/10 shadow-[0_0_16px_rgba(255,200,1,0.18)]">
                            <img
                                src={logoSrc}
                                alt="duo/academy"
                                className="size-7 rounded-lg object-cover"
                            />
                        </span>
                        <div className="flex flex-col leading-none">
                            <span className="text-sm font-bold tracking-tight text-foreground">
                                duo/academy
                            </span>
                            <span className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                                Student Hub
                            </span>
                        </div>
                    </Link>

                    <nav
                        className="hidden items-center gap-1 rounded-full border border-border/70 bg-background/70 p-1 md:flex"
                        aria-label="Student primary navigation"
                    >
                        {studentTabs.map((tab) => {
                            const href = toUrl(tab.href);
                            const isActive = tab.matchPrefixes.some((prefix) =>
                                currentUrl.startsWith(prefix),
                            );

                            return (
                                <Link
                                    key={tab.label}
                                    href={href}
                                    prefetch
                                    className={cn(
                                        'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all',
                                        isActive
                                            ? 'bg-alpha text-black shadow-xs'
                                            : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground',
                                    )}
                                >
                                    <tab.icon className="size-3.5" />
                                    {tab.label}
                                </Link>
                            );
                        })}
                    </nav>
                </div>

                {/* Center / Right: Momentum Pill, Quick Search, Theme Toggle & Avatar */}
                <div className="flex items-center gap-2 md:gap-3">
                    {studentMomentum && (
                        <div className="hidden items-center gap-2 rounded-full border border-alpha/35 bg-alpha/10 px-3 py-1.5 text-xs font-semibold text-amber-800 lg:inline-flex dark:text-alpha">
                            <Flame className="size-3.5 text-amber-500 dark:text-alpha" />
                            <span className="tabular-nums">
                                {completedConcepts}
                                {totalConcepts > 0
                                    ? `/${totalConcepts}`
                                    : ''}{' '}
                                concepts
                            </span>
                            <span className="h-3 w-px bg-alpha/35" />
                            <span className="inline-flex items-center gap-1 text-emerald-700 tabular-nums dark:text-emerald-400">
                                <Sparkles className="size-3" />
                                {overallProgress}%
                            </span>
                        </div>
                    )}

                    <div className="hidden md:block">
                        <GlobalSearch />
                    </div>

                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="size-9 rounded-full text-foreground/80 hover:bg-alpha/10 hover:text-alpha"
                                aria-label="Toggle theme"
                                onClick={() => updateAppearance(nextAppearance)}
                            >
                                <ThemeIcon className="size-4" />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            {nextAppearance === 'dark'
                                ? 'Switch to dark mode'
                                : 'Switch to light mode'}
                        </TooltipContent>
                    </Tooltip>

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                type="button"
                                variant="ghost"
                                className="h-10 gap-1.5 rounded-full px-1.5"
                                aria-label="Open student account menu"
                            >
                                <Avatar className="size-8 overflow-hidden rounded-full border border-alpha/40">
                                    <AvatarImage
                                        src={user.avatar}
                                        alt={user.name}
                                    />
                                    <AvatarFallback className="rounded-full bg-alpha/20 text-xs font-bold text-amber-800 dark:text-alpha">
                                        {getInitials(user.name ?? '')}
                                    </AvatarFallback>
                                </Avatar>
                                <ChevronsUpDown className="hidden size-3.5 text-muted-foreground sm:block" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="w-56" align="end">
                            <UserMenuContent user={user} />
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>
        </header>
    );
}
