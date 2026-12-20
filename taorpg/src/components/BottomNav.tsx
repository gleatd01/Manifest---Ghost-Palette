import { BookOpen, Building2, Compass, Flame, GitBranch, Users } from 'lucide-react';
import { NavTab } from '../types/game';

interface BottomNavProps {
  activeTab: NavTab;
  onChange: (tab: NavTab) => void;
  canBreakthrough: boolean;
  canFoundGeneration: boolean;
  hasAvailableTrial: boolean;
  hasDiscipleAction: boolean;
  hasCityAction?: boolean;
}

export function BottomNav({
  activeTab,
  onChange,
  canBreakthrough,
  canFoundGeneration,
  hasAvailableTrial,
  hasDiscipleAction,
  hasCityAction
}: BottomNavProps) {
  const items: { id: NavTab; label: string; icon: typeof GitBranch; dotColor?: string }[] = [
    {
      id: 'lineage',
      label: 'Lineage',
      icon: GitBranch,
      dotColor: canFoundGeneration ? 'bg-imperial-400' : undefined
    },
    {
      id: 'cultivate',
      label: 'Cultivate',
      icon: Flame,
      dotColor: canBreakthrough ? 'bg-jade-500' : undefined
    },
    {
      id: 'city',
      label: 'City',
      icon: Building2,
      dotColor: hasCityAction ? 'bg-amber-500' : undefined
    },
    {
      id: 'disciples',
      label: 'Disciples',
      icon: Users,
      dotColor: hasDiscipleAction ? 'bg-imperial-500' : undefined
    },
    {
      id: 'sect',
      label: 'World',
      icon: Compass,
      dotColor: hasAvailableTrial ? 'bg-cinnabar-500' : undefined
    },
    {
      id: 'codex',
      label: 'Codex',
      icon: BookOpen
    }
  ];

  return (
    <nav className="sticky bottom-0 z-20 shrink-0 grid grid-cols-6 border-t border-ink-700/20 bg-parchment-50/95 backdrop-blur-md px-1 py-1.5 shadow-[0_-4px_16px_rgba(31,36,33,0.06)]">
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[9.5px] font-bold transition-all ${
              active
                ? 'bg-jade-100/90 text-jade-600 shadow-inner border border-jade-500/25'
                : 'text-ink-500 hover:bg-parchment-200/70 hover:text-ink-900 border border-transparent'
            }`}
          >
            <span className="relative">
              <Icon className="h-4 w-4" strokeWidth={active ? 2.4 : 2} />
              {item.dotColor && (
                <span
                  className={`absolute -top-0.5 -right-1 h-2 w-2 rounded-full ring-2 ring-parchment-50 ${item.dotColor}`}
                />
              )}
            </span>
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
