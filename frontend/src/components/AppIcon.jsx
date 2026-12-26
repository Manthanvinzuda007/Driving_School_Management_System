import {
  AlertCircle,
  Bike,
  Calendar,
  CalendarPlus,
  Car,
  ChartLine,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Flag,
  House,
  IdCard,
  IndianRupee,
  LayoutDashboard,
  LayoutGrid,
  LoaderCircle,
  LogOut,
  MapPin,
  Menu,
  Phone,
  Receipt,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  Siren,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
  User,
  Users,
  WifiOff,
  Wrench,
  X,
} from 'lucide-react';
import { ICON_SIZE, ICON_STROKE_WIDTH } from '../utils/constants';

const ICON_MAP = {
  house: House,
  'calendar-plus': CalendarPlus,
  'chart-line': ChartLine,
  receipt: Receipt,
  user: User,
  users: Users,
  car: Car,
  bike: Bike,
  'triangle-alert': TriangleAlert,
  'id-card': IdCard,
  siren: Siren,
  'indian-rupee': IndianRupee,
  check: Check,
  'check-circle': CheckCircle2,
  x: X,
  'alert-circle': AlertCircle,
  'refresh-cw': RefreshCw,
  loader: LoaderCircle,
  'wifi-off': WifiOff,
  'layout-grid': LayoutGrid,
  'layout-dashboard': LayoutDashboard,
  'chevron-right': ChevronRight,
  clock: Clock,
  calendar: Calendar,
  edit: Edit3,
  download: Download,
  'shield-alert': ShieldAlert,
  'trending-up': TrendingUp,
  'trending-down': TrendingDown,
  menu: Menu,
  search: Search,
  'log-out': LogOut,
  'clipboard-list': ClipboardList,
  wrench: Wrench,
  settings: Settings,
  phone: Phone,
  'map-pin': MapPin,
  flag: Flag,
  'file-text': FileText,
  eye: Eye,
  'eye-off': EyeOff,
};

export function AppIcon({
  name,
  size = ICON_SIZE,
  strokeWidth = ICON_STROKE_WIDTH,
  className = '',
  ...props
}) {
  const IconComponent = ICON_MAP[name] ?? AlertCircle;
  return (
    <IconComponent
      size={size}
      strokeWidth={strokeWidth}
      aria-hidden="true"
      className={className}
      {...props}
    />
  );
}
