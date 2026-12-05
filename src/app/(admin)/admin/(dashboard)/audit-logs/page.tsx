"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/admin/PageHeader";
import { TableSkeletonRows } from "@/components/admin/TableSkeletonRows";
import { Pagination } from "@/components/ui/Pagination";
import { AUDIT_ACTION_LABELS, useAuditLogs } from "@/hooks/admin/useAuditLogs";
import { useRole } from "@/hooks/useRole";
import { PERMISSIONS, getHomePath } from "@/lib/permissions";
import AuditLogsLoading from "./loading";

const formatDate = (value: string) => new Date(value).toLocaleString("vi-VN");

export default function AuditLogsPage() {
  const router = useRouter();
  const { can, permissions } = useRole();
  const allowed = can(PERMISSIONS.USERS_MANAGE);

  const { entries, pagination, loading, action, search, setPage, setAction, setSearch } = useAuditLogs();

  // The API refuses everyone without users.manage anyway
  useEffect(() => {
    if (!allowed) router.replace(getHomePath(permissions));
  }, [allowed, permissions, router]);

  if (!allowed) return <AuditLogsLoading />;

  return (
    <div className="min-h-screen space-y-6 bg-gray-900 p-6">
      <PageHeader title="Nhật ký thao tác" description="Ai đã tạo, sửa hoặc khóa tài khoản và vai trò" />

      <div className="flex flex-wrap gap-3">
        <input
          type="search"
          aria-label="Tìm nhật ký"
          placeholder="Tìm theo người thực hiện hoặc đối tượng…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-gray-600 bg-gray-800 px-3 py-2 text-white sm:w-80"
        />
        <select
          aria-label="Lọc theo hành động"
          value={action}
          onChange={(e) => setAction(e.target.value)}
          className="rounded-lg border border-gray-600 bg-gray-800 px-3 py-2 text-white"
        >
          <option value="">Mọi hành động</option>
          <option value="user">Tài khoản</option>
          <option value="role">Vai trò</option>
          {Object.entries(AUDIT_ACTION_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-700 bg-gray-800">
        <table className="min-w-full divide-y divide-gray-700">
          <thead className="bg-gray-700">
            <tr>
              {["Thời gian", "Người thực hiện", "Hành động", "Đối tượng", "IP"].map((heading) => (
                <th key={heading} className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-white">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-700">
            {loading ? (
              <TableSkeletonRows colSpan={5} />
            ) : entries.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-gray-300">
                  Chưa có thao tác nào
                </td>
              </tr>
            ) : (
              entries.map((entry) => (
                <tr key={entry.id} className="hover:bg-gray-700">
                  <td className="whitespace-nowrap px-6 py-3 text-sm text-gray-300">{formatDate(entry.createdAt)}</td>
                  <td className="px-6 py-3 text-sm text-white">{entry.actorName}</td>
                  <td className="px-6 py-3 text-sm text-white">{AUDIT_ACTION_LABELS[entry.action] ?? entry.action}</td>
                  <td className="px-6 py-3 text-sm text-gray-300">{entry.targetLabel ?? "—"}</td>
                  <td className="px-6 py-3 text-sm text-gray-400">{entry.ip ?? "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && pagination.total_pages > 1 && <Pagination data={pagination} onPageChange={setPage} />}
    </div>
  );
}
