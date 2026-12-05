"use client";

import { useState, useEffect, useMemo, useCallback, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AdminBottomNav } from "@/components/admin/AdminBottomNav";
import { useAppSelector } from "@/store";
import { useRole } from "@/hooks/useRole";
import { PERMISSIONS, getHomePath, type PermissionKey } from "@/lib/permissions";
import { useAdminAuth } from "@/hooks/useStandardAuth";
import { useSocket } from "@/hooks/useSocket";
import { usePendingConsultations } from "@/hooks/admin/usePendingConsultations";
import { useConsultationSocket } from "@/hooks/useConsultationSocket";
import { decodeJWT } from "@/lib/jwt";
import { getAdminToken } from "@/lib/admin-token";

const NotificationDropdown = dynamic(
  () =>
    import("@/components/admin/NotificationDropdown").then((mod) => ({
      default: mod.NotificationDropdown,
    })),
  { ssr: false }
);

const NewConsultationAlertModal = dynamic(
  () =>
    import("@/components/admin/NewConsultationAlertModal").then((mod) => ({
      default: mod.NewConsultationAlertModal,
    })),
  { ssr: false }
);
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  MessageSquare,
  Palette,
  Layers,
  Settings,
  LogOut,
  Menu,
  X,
  User,
  Bell,
  Image,
  BarChart3,
  Megaphone,
  Newspaper,
  UserCog,
  ShieldCheck,
  ScrollText,
} from "lucide-react";
import { exitWithGhost } from "@/lib/motion";
import { PageEnter } from "@/components/PageEnter";

interface SidebarItem {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  path: string;
  badge?: number;
  submenu?: { label: string; path: string }[];
}

interface AdminLayoutProps {
  children: React.ReactNode;
}

function SidebarNavItem({
  item,
  pathname,
  expandedItems,
  isActivePath,
  onToggleSubmenu,
  onNavigate,
}: {
  item: SidebarItem;
  pathname: string;
  expandedItems: string[];
  isActivePath: (path: string) => boolean;
  onToggleSubmenu: (path: string) => void;
  onNavigate: () => void;
}) {
  if (item.submenu) {
    return (
      <div>
        <button
          type="button"
          onClick={() => onToggleSubmenu(item.path)}
          className={`w-full flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
            isActivePath(item.path)
              ? "bg-gray-700 text-white border-r-2 border-white"
              : "text-white hover:bg-gray-700"
          }`}
        >
          <div className="flex items-center gap-3">
            <item.icon className="size-5 text-white" />
            <span>{item.label}</span>
            {item.badge && (
              <span className="px-2 py-1 text-xs bg-gray-700 text-white rounded-full">
                {item.badge}
              </span>
            )}
          </div>
        </button>
        {expandedItems.includes(item.path) && (
          <div className="ml-6 mt-1 space-y-1">
            {item.submenu.map((subItem) => (
              <Link
                prefetch={false}
                key={subItem.path}
                href={subItem.path}
                onClick={onNavigate}
                className={`block px-3 py-2 text-sm rounded-lg transition-colors ${
                  pathname === subItem.path
                    ? "bg-gray-700 text-white"
                    : "text-white hover:bg-gray-700"
                }`}
              >
                {subItem.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <Link
      prefetch={false}
      href={item.path}
      onClick={onNavigate}
      className={`flex items-center gap-3 px-3 py-3 lg:py-2 text-sm font-medium rounded-lg transition-colors ${
        isActivePath(item.path)
          ? "bg-gray-700 text-white border-r-2 border-white"
          : "text-white hover:bg-gray-700"
      }`}
    >
      <item.icon className="size-5 text-white" />
      <span>{item.label}</span>
      {item.badge && (
        <span className="ml-auto px-2 py-1 text-xs bg-gray-700 text-white rounded-full">
          {item.badge}
        </span>
      )}
    </Link>
  );
}

function AdminSidebar({
  sidebarOpen,
  sidebarItems,
  pathname,
  expandedItems,
  isActivePath,
  onClose,
  onToggleSubmenu,
}: {
  sidebarOpen: boolean;
  sidebarItems: SidebarItem[];
  pathname: string;
  expandedItems: string[];
  isActivePath: (path: string) => boolean;
  onClose: () => void;
  onToggleSubmenu: (path: string) => void;
}) {
  return (
    <div
      className={`fixed inset-y-0 left-0 z-50 w-64 bg-gray-800 border-r border-gray-700 transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static ${
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      <div className="flex items-center justify-between h-16 px-6 border-b border-gray-700">
        <div className="flex items-center gap-3">
          <div className="size-8 bg-white rounded-lg flex items-center justify-center">
            <Package className="size-5 text-black" />
          </div>
          <h1 className="text-xl font-bold text-white">Admin Panel</h1>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="lg:hidden p-1 rounded-md hover:bg-gray-700"
        >
          <X className="size-5 text-white" />
        </button>
      </div>

      <nav className="mt-4 h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain px-3 pb-8">
        <div className="space-y-1">
          {sidebarItems.map((item) => (
            <SidebarNavItem
              key={item.path}
              item={item}
              pathname={pathname}
              expandedItems={expandedItems}
              isActivePath={isActivePath}
              onToggleSubmenu={onToggleSubmenu}
              onNavigate={onClose}
            />
          ))}
        </div>
      </nav>
    </div>
  );
}

function ProfileDropdown({
  user,
  isOpen,
  onToggle,
  onClose,
  onLogout,
}: {
  user: { name?: string | null; email?: string | null } | null | undefined;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onLogout: () => void;
}) {
  return (
    <div className="relative profile-dropdown">
      <button
        type="button"
        onClick={onToggle}
        className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-700 transition-colors"
      >
        <div className="size-8 bg-gray-700 rounded-full flex items-center justify-center">
          <User className="size-4 text-white" />
        </div>
        <span className="hidden md:block text-sm font-medium text-white">
          {user?.name || "Admin"}
        </span>
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-1 w-48 bg-gray-800 rounded-lg border border-gray-700 z-50">
          <div className="py-2">
            <div className="px-4 py-2 border-b border-gray-700">
              <p className="text-sm font-medium text-white">
                {user?.name || "Admin"}
              </p>
              <p className="text-xs text-white">
                {user?.email || "admin@example.com"}
              </p>
            </div>

            <Link
              prefetch={false}
              href="/admin/profile"
              onClick={onClose}
              className="flex items-center gap-3 px-4 py-2 text-sm text-white hover:bg-gray-700 transition-colors"
            >
              <User className="size-4 text-white" />
              Hồ sơ cá nhân
            </Link>

            <Link
              prefetch={false}
              href="/admin/settings"
              onClick={onClose}
              className="flex items-center gap-3 px-4 py-2 text-sm text-white hover:bg-gray-700 transition-colors"
            >
              <Settings className="size-4 text-white" />
              Cài đặt
            </Link>

            <div className="border-t border-gray-700 mt-1 pt-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLogout();
                }}
                className="flex items-center gap-3 px-4 py-2 text-sm text-white hover:bg-gray-700 transition-colors w-full text-left"
              >
                <LogOut className="size-4 text-white" />
                Đăng xuất
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminTopHeader({
  greeting,
  user,
  unreadCount,
  isConnected,
  notificationDropdownOpen,
  profileDropdownOpen,
  onOpenSidebar,
  onToggleNotifications,
  onCloseNotifications,
  onToggleProfile,
  onCloseProfile,
  onLogout,
}: {
  greeting: string;
  user: { name?: string | null; email?: string | null } | null | undefined;
  unreadCount: number;
  isConnected: boolean;
  notificationDropdownOpen: boolean;
  profileDropdownOpen: boolean;
  onOpenSidebar: () => void;
  onToggleNotifications: () => void;
  onCloseNotifications: () => void;
  onToggleProfile: () => void;
  onCloseProfile: () => void;
  onLogout: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 bg-gray-800 border-b border-gray-700 px-3 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 sm:py-4">
      <div className="flex items-center justify-between">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Mở menu"
            className="hidden sm:block lg:hidden p-2 rounded-md hover:bg-gray-700"
          >
            <Menu className="size-5 text-white" />
          </button>
          <div>
            <h2 className="truncate text-base font-semibold text-white sm:text-lg">{greeting}</h2>
            <p className="truncate text-sm text-white">{user?.name || "Admin"}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-4">
          <div className="relative notification-dropdown">
            <button
              type="button"
              onClick={onToggleNotifications}
              className="relative flex size-11 items-center justify-center rounded-lg hover:bg-gray-700 transition-colors sm:size-auto sm:p-2"
              title={`${unreadCount} thông báo chưa đọc${
                isConnected ? " (Real-time)" : " (Offline)"
              }`}
            >
              <Bell className="size-5 text-white" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4 h-4 bg-white text-black text-xs rounded-full flex items-center justify-center px-1">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
              {!isConnected && (
                <span className="absolute -bottom-1 -right-1 size-2 bg-gray-500 rounded-full"></span>
              )}
            </button>

            <NotificationDropdown
              isOpen={notificationDropdownOpen}
              onClose={onCloseNotifications}
              unreadCount={unreadCount}
            />
          </div>

          <ProfileDropdown
            user={user}
            isOpen={profileDropdownOpen}
            onToggle={onToggleProfile}
            onClose={onCloseProfile}
            onLogout={onLogout}
          />
        </div>
      </div>
    </header>
  );
}

function AdminMainContent({
  isAdminReady,
  children,
}: {
  isAdminReady: boolean | null;
  children: React.ReactNode;
}) {
  return (
    <main data-page className="min-w-0 flex-1 bg-zinc-950 p-3 pb-24 sm:p-6 sm:pb-24 lg:pb-6">
      {isAdminReady ? (
        children
      ) : (
        <div className="flex items-center justify-center h-[60vh]">
          <div className="animate-spin rounded-full size-16 border-b-2 border-white" />
        </div>
      )}
    </main>
  );
}

function SidebarOverlay({
  show,
  onClose,
}: {
  show: boolean;
  onClose: () => void;
}) {
  if (!show) {
    return null;
  }

  return (
    <div
      ref={exitWithGhost}
      className="motion-backdrop fixed inset-0 z-40 bg-zinc-950/75 lg:hidden"
      onClick={onClose}
      role="presentation"
    />
  );
}

// Permission needed to see each menu entry (the API enforces the same permissions)
const SIDEBAR_PERMISSIONS: Record<string, PermissionKey> = {
  "/admin/dashboard": PERMISSIONS.DASHBOARD_VIEW,
  "/admin/products": PERMISSIONS.PRODUCTS_VIEW,
  "/admin/orders": PERMISSIONS.ORDERS_VIEW,
  "/admin/customers": PERMISSIONS.CUSTOMERS_VIEW,
  "/admin/consultations": PERMISSIONS.CONSULTATIONS_VIEW,
  "/admin/colors": PERMISSIONS.CATALOG_VIEW,
  "/admin/capacities": PERMISSIONS.CATALOG_VIEW,
  "/admin/categories": PERMISSIONS.CATALOG_VIEW,
  "/admin/hero-images": PERMISSIONS.HERO_IMAGES_VIEW,
  "/admin/promotional-banners": PERMISSIONS.BANNERS_VIEW,
  "/admin/news": PERMISSIONS.NEWS_VIEW,
  "/admin/statistics": PERMISSIONS.DASHBOARD_VIEW,
  "/admin/users": PERMISSIONS.USERS_MANAGE,
  "/admin/roles": PERMISSIONS.ROLES_MANAGE,
  "/admin/audit-logs": PERMISSIONS.USERS_MANAGE,
  "/admin/settings": PERMISSIONS.SETTINGS_MANAGE,
};

// Matches useAuthRefresh, which refreshes the token once less than 10 minutes remain
const TOKEN_FRESH_SECONDS = 600;

function hasFreshStoredToken(): boolean {
  const token = getAdminToken();
  const exp = token ? decodeJWT(token)?.exp : undefined;
  return exp !== undefined && exp - Date.now() / 1000 > TOKEN_FRESH_SECONDS;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expandedItems, setExpandedItems] = useState<string[]>([]);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notificationDropdownOpen, setNotificationDropdownOpen] =
    useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);
  const { can, permissions, mustChangePassword } = useRole();

  // Send people away from sections their role cannot open (e.g. a login landing on the dashboard)
  useEffect(() => {
    if (!user?.permissions) return;
    const section = Object.keys(SIDEBAR_PERMISSIONS).find((p) => pathname === p || pathname.startsWith(p + "/"));
    if (section && !can(SIDEBAR_PERMISSIONS[section])) router.replace(getHomePath(permissions));
  }, [user?.permissions, pathname, can, permissions, router]);

  // A temporary password has to be replaced before anything else in the admin can be used
  useEffect(() => {
    if (mustChangePassword && pathname !== "/admin/profile") {
      router.replace("/admin/profile");
    }
  }, [mustChangePassword, pathname, router]);

  // Sử dụng standardized admin authentication hook
  const { isAdminReady, sessionChecked, logout: performLogout } = useAdminAuth();

  // A token that is comfortably within its lifetime means the session is very likely valid, so
  // start rendering (and fetching) the page right away instead of waiting for the verify round
  // trip. Data hooks send the Redux token without a 401 retry, so when it is expired or about to
  // be refreshed by useAuthRefresh (under TOKEN_FRESH_SECONDS left) we keep waiting for verify.
  // If verification fails the token is cleared, this turns false and useAdminAuth redirects to
  // the login page. The API enforces auth on every request regardless.
  // Read through useSyncExternalStore (server snapshot false) so hydration stays consistent.
  const hasFreshToken = useSyncExternalStore(
    () => () => {},
    hasFreshStoredToken,
    () => false
  );
  const showContent = isAdminReady || (!sessionChecked && hasFreshToken);

  // Initialize Socket.IO for real-time notifications
  const { isConnected, unreadCount } = useSocket();

  // Get pending consultations count
  // Skipped while a temporary password is pending or without consultations.view (both get 403)
  const { pendingCount, refetch: refetchPendingCount } = usePendingConsultations(
    !mustChangePassword && can(PERMISSIONS.CONSULTATIONS_VIEW)
  );

  // Listen for consultation socket events to refresh pending count
  useConsultationSocket({
    onConsultationUpdate: refetchPendingCount,
    enabled: isConnected,
  });

  // Memoize sidebar items - only recalculate when pendingCount changes
  const sidebarItems: SidebarItem[] = useMemo(() => [
    {
      icon: LayoutDashboard,
      label: "Dashboard",
      path: "/admin/dashboard",
    },
    {
      icon: Package,
      label: "Danh sách sản phẩm",
      path: "/admin/products",
    },
    {
      icon: ShoppingCart,
      label: "Đơn hàng",
      path: "/admin/orders",
    },
    {
      icon: Users,
      label: "Khách hàng",
      path: "/admin/customers",
    },
    {
      icon: MessageSquare,
      label: "Tư vấn",
      path: "/admin/consultations",
      badge: pendingCount > 0 ? pendingCount : undefined,
    },
    {
      icon: Palette,
      label: "Màu sắc",
      path: "/admin/colors",
    },
    {
      icon: Layers,
      label: "Dung tích",
      path: "/admin/capacities",
    },
    {
      icon: Package,
      label: "Danh mục",
      path: "/admin/categories",
    },
    {
      icon: Image,
      label: "Hero Images",
      path: "/admin/hero-images",
    },
    {
      icon: Megaphone,
      label: "Banner quảng cáo",
      path: "/admin/promotional-banners",
    },
    {
      icon: Newspaper,
      label: "Tin tức",
      path: "/admin/news",
    },
    {
      icon: BarChart3,
      label: "Thống kê",
      path: "/admin/statistics",
    },
    {
      icon: UserCog,
      label: "Quản lý tài khoản",
      path: "/admin/users",
    },
    {
      icon: ShieldCheck,
      label: "Vai trò & Quyền",
      path: "/admin/roles",
    },
    {
      icon: ScrollText,
      label: "Nhật ký thao tác",
      path: "/admin/audit-logs",
    },
    {
      icon: Settings,
      label: "Cấu hình Hiệu ứng",
      path: "/admin/settings",
    },
  ].filter((item) => {
    const required = SIDEBAR_PERMISSIONS[item.path];
    return !required || can(required);
  }), [pendingCount, can]);

  // Close dropdowns when clicking outside - only attach listener when a dropdown is open
  useEffect(() => {
    if (!profileDropdownOpen && !notificationDropdownOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (profileDropdownOpen && !target.closest(".profile-dropdown")) {
        setProfileDropdownOpen(false);
      }
      if (
        notificationDropdownOpen &&
        !target.closest(".notification-dropdown")
      ) {
        setNotificationDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [profileDropdownOpen, notificationDropdownOpen]);

  const handleLogout = useCallback(async () => {
    await performLogout();
  }, [performLogout]);

  const toggleSubmenu = useCallback((path: string) => {
    setExpandedItems((prev) =>
      prev.includes(path)
        ? prev.filter((item) => item !== path)
        : [...prev, path]
    );
  }, []);

  const isActivePath = useCallback((path: string) => {
    return pathname === path || pathname.startsWith(path + "/");
  }, [pathname]);

  // Memoize greeting - only recalculate on mount
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 11) return "Chào buổi sáng";
    if (hour >= 11 && hour < 14) return "Chào buổi trưa";
    if (hour >= 14 && hour < 18) return "Chào buổi chiều";
    if (hour >= 18 && hour < 22) return "Chào buổi tối";
    return "Chào đêm khuya";
  }, []);

  return (
    <div className="min-h-screen bg-zinc-950 flex">
      <PageEnter />
      <AdminSidebar
        sidebarOpen={sidebarOpen}
        sidebarItems={sidebarItems}
        pathname={pathname}
        expandedItems={expandedItems}
        isActivePath={isActivePath}
        onClose={() => setSidebarOpen(false)}
        onToggleSubmenu={toggleSubmenu}
      />

      <div className="flex min-w-0 flex-1 flex-col lg:ml-0">
        <AdminTopHeader
          greeting={greeting}
          user={user}
          unreadCount={unreadCount}
          isConnected={isConnected}
          notificationDropdownOpen={notificationDropdownOpen}
          profileDropdownOpen={profileDropdownOpen}
          onOpenSidebar={() => setSidebarOpen(true)}
          onToggleNotifications={() =>
            setNotificationDropdownOpen(!notificationDropdownOpen)
          }
          onCloseNotifications={() => setNotificationDropdownOpen(false)}
          onToggleProfile={() => setProfileDropdownOpen(!profileDropdownOpen)}
          onCloseProfile={() => setProfileDropdownOpen(false)}
          onLogout={handleLogout}
        />
        <AdminMainContent isAdminReady={showContent}>
          {children}
        </AdminMainContent>
      </div>

      <AdminBottomNav
        pathname={pathname}
        pendingCount={pendingCount}
        onOpenMenu={() => setSidebarOpen(true)}
      />

      <SidebarOverlay show={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Blocking full-screen alert for new customer consultations — the bell
          icon alone (shake + badge) is too easy to miss or mistake for noise. */}
      <NewConsultationAlertModal />
    </div>
  );
}

export default AdminLayout;
