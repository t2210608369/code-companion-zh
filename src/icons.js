import {
  BookOpen,
  BookOpenText,
  MousePointer2,
  Braces,
  FileUp,
  FileCode2,
  FileDiff,
  Files,
  GitCompare,
  GitBranch,
  BookA,
  Library,
  Lightbulb,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  ChevronUp,
  ArrowRight,
  ArrowLeft,
  CircleCheck,
  Check,
  CheckCheck,
  ClipboardPaste,
  Copy,
  X,
  Plus,
  Minus,
  LockKeyhole,
  ShieldCheck,
  Info,
  CircleHelp,
  Search,
  ListTree,
  FolderOpen,
  FolderTree,
  Clapperboard,
  Film,
  ShoppingBag,
  Palette,
  Sparkles,
  CodeXml,
  GraduationCap,
  RotateCcw,
  MonitorPlay,
  PencilLine,
  Play,
  Pause,
  SlidersHorizontal,
  ALargeSmall,
  MessageCircleQuestion,
  Download,
  FileText,
  MessageSquareText,
  Layers,
  Eye,
  Keyboard,
  Target,
  ExternalLink,
  CornerDownRight,
  Bookmark,
  Trash2,
  ArrowUpRight,
  PanelRightOpen,
  Maximize2,
  Minimize2,
  CheckCircle2,
  ListChecks,
} from 'lucide';
const shapes = {
  BookOpen,
  BookOpenText,
  MousePointer2,
  Braces,
  FileUp,
  FileCode2,
  FileDiff,
  Files,
  GitCompare,
  GitBranch,
  BookA,
  Library,
  Lightbulb,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  ChevronUp,
  ArrowRight,
  ArrowLeft,
  CircleCheck,
  Check,
  CheckCheck,
  ClipboardPaste,
  Copy,
  X,
  Plus,
  Minus,
  LockKeyhole,
  ShieldCheck,
  Info,
  CircleHelp,
  Search,
  ListTree,
  FolderOpen,
  FolderTree,
  Clapperboard,
  Film,
  ShoppingBag,
  Palette,
  Sparkles,
  CodeXml,
  GraduationCap,
  RotateCcw,
  MonitorPlay,
  PencilLine,
  Play,
  Pause,
  SlidersHorizontal,
  ALargeSmall,
  MessageCircleQuestion,
  Download,
  FileText,
  MessageSquareText,
  Layers,
  Eye,
  Keyboard,
  Target,
  ExternalLink,
  CornerDownRight,
  Bookmark,
  Trash2,
  ArrowUpRight,
  PanelRightOpen,
  Maximize2,
  Minimize2,
  CheckCircle2,
  ListChecks,
};
export function icon(name, size = 18) {
  const svg = shapes[name] || shapes.FileText;
  return (
    '<svg aria-hidden="true" width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">' +
    svg
      .map(
        ([tag, o]) =>
          '<' +
          tag +
          ' ' +
          Object.entries(o)
            .map(([k, v]) => k + '="' + v + '"')
            .join(' ') +
          ' />',
      )
      .join('') +
    '</svg>'
  );
}
export const brand =
  '<svg aria-hidden="true" width="37" height="37" viewBox="0 0 40 40"><rect width="40" height="40" rx="12" fill="#5748e9"/><path d="M6.5 11.5Q14 10 20 14Q26 10 33.5 11.5V29Q26 28 20 31Q14 28 6.5 29Z" fill="#fff"/><path d="M20 14V31" stroke="#c6c1ff" stroke-width="1.6"/><path d="m15.5 17-4 3.5 4 3.5m9-7 4 3.5-4 3.5" fill="none" stroke="#5748e9" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4"/></svg>';
export const reactIcon =
  '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#65d9fe" stroke-width="1.4"><circle cx="12" cy="12" r="2" fill="#65d9fe" stroke="none"/>' +
  [0, 60, 120]
    .map((a) => '<ellipse cx="12" cy="12" rx="11" ry="4.25" transform="rotate(' + a + ' 12 12)"/>')
    .join('') +
  '</svg>';
export const escape = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x],
  );
