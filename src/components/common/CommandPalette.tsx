import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Command,
  CreditCard,
  FileText,
  Home,
  LayoutDashboard,
  LayoutTemplate,
  Moon,
  Plus,
  Search,
  Settings,
  Shield,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useAppTheme } from '../../lib/appTheme';
import { useActiveUser } from '../../lib/storage';
import { useIsAdmin } from '../../lib/adminAuth';

interface CommandItem {
  id: string;
  label: string;
  section: string;
  keywords?: string;
  icon: React.ElementType;
  action: () => void;
}

export const CommandPalette: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useAppTheme();
  const activeUser = useActiveUser();
  const isAdmin = useIsAdmin();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      const t = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [open]);

  const commands = useMemo<CommandItem[]>(() => {
    const go = (path: string) => {
      setOpen(false);
      navigate(path);
    };

    const items: CommandItem[] = [
      { id: 'home', label: 'Home', section: 'Navigate', keywords: 'landing', icon: Home, action: () => go('/') },
      { id: 'templates', label: 'Browse Templates', section: 'Navigate', keywords: 'designs', icon: LayoutTemplate, action: () => go('/templates') },
      { id: 'pricing', label: 'Pricing & Plans', section: 'Navigate', keywords: 'pro starter', icon: CreditCard, action: () => go('/pricing') },
      { id: 'help', label: 'Help Center', section: 'Navigate', keywords: 'support docs', icon: FileText, action: () => go('/help') },
      {
        id: 'theme',
        label: isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        section: 'Preferences',
        keywords: 'appearance theme',
        icon: isDark ? Sun : Moon,
        action: () => {
          toggleTheme();
          setOpen(false);
        },
      },
    ];

    if (activeUser) {
      items.unshift(
        { id: 'dash', label: 'Dashboard Overview', section: 'Workspace', keywords: 'home', icon: LayoutDashboard, action: () => go('/dashboard') },
        { id: 'new-site', label: 'Create New Website', section: 'Workspace', keywords: 'new build', icon: Plus, action: () => go('/dashboard/websites/new') },
        { id: 'profile', label: 'Edit Profile', section: 'Workspace', keywords: 'account bio', icon: User, action: () => go('/dashboard/profile') },
        { id: 'notifs', label: 'Notification Inbox', section: 'Workspace', keywords: 'alerts', icon: Bell, action: () => go('/dashboard/notifications') },
        { id: 'settings', label: 'Account Settings & Security', section: 'Workspace', keywords: '2fa password', icon: Settings, action: () => go('/dashboard/settings') },
      );
      if (isAdmin) {
        items.push({ id: 'admin', label: 'Admin Panel', section: 'Admin', keywords: 'manage', icon: Shield, action: () => go('/admin') });
      }
    } else {
      items.push({ id: 'auth', label: 'Sign in or Create Account', section: 'Account', keywords: 'login signup', icon: User, action: () => go('/auth') });
    }

    return items;
  }, [activeUser, isAdmin, isDark, navigate, toggleTheme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.section.toLowerCase().includes(q) ||
        (c.keywords && c.keywords.toLowerCase().includes(q)),
    );
  }, [commands, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter' && filtered[selectedIndex]) {
      e.preventDefault();
      filtered[selectedIndex].action();
    }
  };

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/45 px-4 pt-[14vh] backdrop-blur-sm"
      onClick={() => setOpen(false)}
    >
      <div
        className={`ios-modal-solid w-full max-w-[520px] overflow-hidden rounded-2xl border shadow-2xl ${
          isDark
            ? 'border-white/10 bg-[#1C1C1E] text-white'
            : 'border-black/10 bg-white text-[#111113]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`flex items-center gap-3 border-b px-4 py-3 ${
            isDark ? 'border-white/10' : 'border-black/8'
          }`}
        >
          <Search className="h-4 w-4 shrink-0 text-[#8E8E93]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Type a command or search..."
            aria-label="Search commands"
            className="min-w-0 flex-1 bg-transparent text-[15px] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close command palette"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#8E8E93] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[340px] overflow-y-auto p-2" role="listbox">
          {filtered.length === 0 ? (
            <p className="px-3 py-6 text-center text-[13.5px] text-[#8E8E93]">
              No matching commands found.
            </p>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={item.action}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#007AFF] text-white'
                      : isDark
                        ? 'text-white/90 hover:bg-white/5'
                        : 'text-[#111113] hover:bg-black/5'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate font-medium">{item.label}</span>
                  </span>
                  <span
                    className={`shrink-0 text-[11px] font-medium ${
                      active ? 'text-white/80' : 'text-[#8E8E93]'
                    }`}
                  >
                    {item.section}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div
          className={`flex items-center justify-between border-t px-4 py-2 text-[11.5px] text-[#8E8E93] ${
            isDark ? 'border-white/10' : 'border-black/8'
          }`}
        >
          <span className="inline-flex items-center gap-1">
            <Command className="h-3 w-3" aria-hidden="true" />K to toggle
          </span>
          <span>↑↓ navigate · ↵ select · esc close</span>
        </div>
      </div>
    </div>,
    document.body,
  );
};
