import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { getAdminAuthHeaders } from "@/lib/admin-token";
import type { PaginationMeta } from "@/types";

export interface AuditLogEntry {
  id: string;
  actorName: string;
  action: string;
  targetType: string;
  targetLabel: string | null;
  details: Record<string, unknown> | null;
  ip: string | null;
  createdAt: string;
}

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  "user.create": "Tạo tài khoản",
  "user.change_role": "Đổi vai trò tài khoản",
  "user.lock": "Khóa tài khoản",
  "user.unlock": "Mở khóa tài khoản",
  "user.update": "Sửa thông tin tài khoản",
  "user.reset_password": "Đặt lại mật khẩu",
  "role.create": "Tạo vai trò",
  "role.update": "Sửa vai trò",
  "role.delete": "Xóa vai trò",
};

export function useAuditLogs() {
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    const params = new URLSearchParams({ page: String(page), limit: "30" });
    if (action) params.set("action", action);
    if (debouncedSearch) params.set("search", debouncedSearch);

    setLoading(true);
    try {
      const response = await fetch(`/api/admin/audit-logs?${params}`, {
        headers: { "Content-Type": "application/json", ...getAdminAuthHeaders() },
        signal: controller.signal,
      });
      const body = await response.json().catch(() => null);
      if (controller.signal.aborted) return;
      if (response.ok && body?.success) {
        setEntries(body.data.items);
        setPagination(body.data.pagination);
      } else {
        toast.error(body?.error?.message || "Không thể tải nhật ký");
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) toast.error("Lỗi kết nối. Vui lòng thử lại.");
      return;
    }
    setLoading(false);
  }, [page, action, debouncedSearch]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    return () => controllerRef.current?.abort();
  }, [load]);

  return {
    entries,
    pagination,
    loading,
    action,
    search,
    setPage,
    setAction: (value: string) => {
      setAction(value);
      setPage(1);
    },
    setSearch: (value: string) => {
      setSearch(value);
      setPage(1);
    },
  };
}
