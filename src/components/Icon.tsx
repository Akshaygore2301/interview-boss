import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  CirclePlay,
  FileText,
  Lightbulb,
  Lock,
  Menu,
  Pause,
  Play,
  RotateCcw,
  StepBack,
  StepForward,
  TriangleExclamationPoint,
  X,
  Zap,
} from "lucide-react";

// The only file that knows which icon library is used. To switch to Nucleo,
// replace the components in this map; every caller stays the same.
const icons = {
  "arrow-left": ArrowLeft,
  "arrow-right": ArrowRight,
  "arrow-up-right": ArrowUpRight,
  article: FileText,
  book: BookOpen,
  check: Check,
  "chevron-down": ChevronDown,
  "chevron-right": ChevronRight,
  close: X,
  idea: Lightbulb,
  lock: Lock,
  menu: Menu,
  pause: Pause,
  play: Play,
  reset: RotateCcw,
  step: StepForward,
  "step-back": StepBack,
  video: CirclePlay,
  warning: TriangleExclamationPoint,
  zap: Zap,
} as const;

export type IconName = keyof typeof icons;

type IconProps = {
  name: IconName;
  size?: 12 | 14 | 16 | 18 | 20 | 24;
  className?: string;
  label?: string;
};

export function Icon({ name, size = 16, className, label }: IconProps) {
  const Component = icons[name];
  return (
    <Component
      size={size}
      strokeWidth={1}
      nonScalingStroke
      className={className}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
    />
  );
}
