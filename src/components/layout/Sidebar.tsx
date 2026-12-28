import {
  TerminalSquare,
  FolderGit2,
  PlugZap,
  ScrollText,
  BookMarked,
} from 'lucide-react';
import type { NavSection } from '../../types/workspace';

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  reviewCount: number;
  failedOrStaleCount: number;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: typeof TerminalSquare;
}> = [
  { id: 'command', label: 'Command Center', shortLabel: 'Center', icon: TerminalSquare },
  { id: 'repo', label: 'Repo Intelligence', shortLabel: 'Repo AI', icon: FolderGit2 },
  { id: 'connections', label: 'Connections & AI', shortLabel: 'Apps/AI', icon: PlugZap },
  { id: 'activity', label: 'Activity & Export', shortLabel: 'Logs', icon: ScrollText },
  { id: 'spec', label: 'Spec & Decisions', shortLabel: 'Spec', icon: BookMarked },
];

export function Sidebar({
  activeSection,
  onSelect,
  reviewCount,
  failedOrStaleCount,
}: SidebarProps) {
  return (
    <nav className="flex w-16 shrink-0 flex-col items-center justify-between border-r border-[#1e354c] bg-[#0a1420] py-3">
      <div className="flex w-full flex-col items-center gap-1.5 px-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          const showAlert = item.id === 'command' && (reviewCount > 0 || failedOrStaleCount > 0);
          return (
            <button
              key={item.id}
              onClick={() => onSelect(item.id)}
              title={item.label}
              className={`group relative flex w-full flex-col items-center gap-1 rounded-lg px-1 py-2 text-[10px] font-medium transition cursor-pointer ${
                active
                  ? 'bg-teal-500/15 text-teal-300 border border-teal-400/30'
                  : 'text-slate-400 border border-transparent hover:bg-[#122234] hover:text-slate-200'
              }`}
            >
              <Icon className="h-4.5 w-4.5" />
              <span className="truncate">{item.shortLabel}</span>
              {showAlert && (
                <span
                  className={`absolute top-1.5 right-1.5 h-2 w-2 rounded-full ${
                    failedOrStaleCount > 0 ? 'bg-rose-400' : 'bg-amber-400'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col items-center gap-1 px-2 text-center">
        <div className="h-1.5 w-1.5 rounded-full bg-teal-400" title="Local persistence active" />
        <span className="text-[9px] leading-tight text-slate-500">v0.1<br />Local</span>
      </div>
    </nav>
  );
}
