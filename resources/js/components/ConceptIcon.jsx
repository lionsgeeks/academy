import { getConceptIconMeta } from '@/lib/conceptIcons';
import { cn } from '@/lib/utils';

export default function ConceptIcon({
    icon,
    type,
    className = 'size-5',
    strokeWidth = 1.9,
}) {
    const meta = getConceptIconMeta(icon, type);
    const IconComponent = meta.component;

    return (
        <IconComponent
            className={cn(meta.iconClass, className)}
            strokeWidth={strokeWidth}
            aria-hidden="true"
        />
    );
}
