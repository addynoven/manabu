import React from 'react';
import {
  ArrowRight, Bell, Check, CheckCircle2, ChevronRight, CircleAlert, CircleHelp, CirclePlay,
  Flame, Gauge, Grid2x2, Lightbulb, LayoutGrid, LogIn, Mail, Map as MapIcon, BookOpen,
  Medal, Menu, PenLine, PencilLine, Play, PlusCircle, RefreshCw, Rows3, Search, Settings,
  Shuffle, Subtitles, Swords, Table2, Timer, Brain, Eye, Volume2, Zap, X, BadgeCheck,
  Clock, ListChecks, Mic, Shapes, SearchCheck, Signature, type LucideIcon,
} from 'lucide-react';

/** Legacy Material Symbols names mapped onto the lucide set so one icon family is used everywhere. */
const ICONS: Record<string, LucideIcon> = {
  volume_up: Volume2, check: Check, bolt: Zap, verified: BadgeCheck, search: Search,
  refresh: RefreshCw, play_arrow: Play, local_fire_department: Flame, draw: PenLine,
  close: X, chevron_right: ChevronRight, check_circle: CheckCircle2, visibility: Eye,
  timer: Timer, task_alt: ListChecks, table_rows: Rows3, table_chart: Table2, swords: Swords,
  subtitles: Subtitles, shuffle: Shuffle, settings: Settings, score: Gauge, schedule: Clock,
  record_voice_over: Mic, psychology: Brain, play_circle: CirclePlay, notifications: Bell,
  military_tech: Medal, menu_book: BookOpen, map: MapIcon, manage_search: SearchCheck,
  mail: Mail, login: LogIn, lightbulb: Lightbulb, grid_view: LayoutGrid, gesture: Signature,
  error_outline: CircleAlert, error: CircleAlert, edit_note: PencilLine, category: Shapes,
  arrow_right: ArrowRight, add_circle: PlusCircle, menu: Menu, grid: Grid2x2,
};

export interface IconProps {
  name: string;
  className?: string;
}

/** Sized by font-size (1em) so existing `text-[18px]` classes keep controlling dimensions. */
export function Icon({ name, className = '' }: IconProps) {
  const Glyph = ICONS[name] ?? CircleHelp;
  return <Glyph aria-hidden="true" width="1em" height="1em" strokeWidth={1.75} className={`inline-block shrink-0 ${className}`} />;
}
