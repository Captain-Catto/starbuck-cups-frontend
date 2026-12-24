"use client";

import { memo, useCallback, useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  User,
  MessageSquare,
  Phone,
  Shield,
  Calendar,
  Clock,
  Edit2,
  Check,
  X,
} from "lucide-react";
import { useAppSelector } from "@/store";
import { getAdminToken } from "@/lib/admin-token";
import { ageThisYear, daysToBirthday, formatBirthday, parseBirthday } from "@/lib/birthday";
import { messengerUrl, zaloUrl } from "@/lib/contactLinks";

interface Customer {
  id: string;
  messengerId?: string | null;
  zaloId?: string | null;
  fullName: string;
  customerPhones?: Array<{ id: string; phoneNumber: string; isMain?: boolean }>;
  notes?: string | null;
  isVip?: boolean;
  birthDay?: number | null;
  birthMonth?: number | null;
  birthYear?: number | null;
  createdAt: string;
  updatedAt: string;
  createdByAdminId: string;
  createdByAdmin: {
    username: string;
    email: string;
  };
}

interface CustomerInfoManagerProps {
  customer: Customer;
  onCustomerUpdate?: () => void;
}

interface CustomerFormData {
  fullName: string;
  messengerId: string;
  zaloId: string;
  phone: string;
  notes: string;
  isVip: boolean;
  /** "dd/mm" or "dd/mm/yyyy" */
  birthday: string;
}

const formatDate = (dateString: string) =>
  new Date(dateString).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

/** The phone typed when the customer was added (the main one) */
const mainPhone = (c: Customer) =>
  (c.customerPhones?.find((p) => p.isMain) ?? c.customerPhones?.[0])?.phoneNumber ?? "";

const PHONE_ICON = <Phone className="size-5 text-gray-400" />;
const MESSAGE_ICON = <MessageSquare className="size-5 text-gray-400" />;
const SHIELD_ICON = <Shield className="size-5 text-gray-400" />;
const CALENDAR_ICON = <Calendar className="size-5 text-gray-400" />;
const CLOCK_ICON = <Clock className="size-5 text-gray-400" />;

const InfoRow = memo(function InfoRow({
  icon,
  value,
  label,
  valueClassName = "text-white",
  href,
}: {
  icon: ReactNode;
  value: string;
  label: string;
  valueClassName?: string;
  /** Makes the value a link opening in a new tab (e.g. the customer's Messenger chat) */
  href?: string | null;
}) {
  return (
    <div className="flex items-center gap-3">
      {icon}
      <div className="min-w-0">
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="block truncate text-sm font-medium text-sky-400 underline-offset-2 hover:underline"
            title="Mở link"
          >
            {value}
          </a>
        ) : (
          <div className={`text-sm font-medium ${valueClassName}`}>{value}</div>
        )}
        <div className="text-sm text-gray-400">{label}</div>
      </div>
    </div>
  );
});

const CustomerHeader = memo(function CustomerHeader({
  customer,
  isEditing,
  onEdit,
  onSave,
  onCancel,
}: {
  customer: Customer;
  isEditing: boolean;
  onEdit: () => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div className="flex items-center gap-4">
        <div className="size-16 bg-green-100 rounded-full flex items-center justify-center">
          <User className="size-8 text-green-600" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-white">
            {customer.fullName || "Chưa có tên"}
          </h2>
          <p className="text-gray-400">ID: {customer.id}</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
              Hoạt động
            </span>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {!isEditing ? (
          <button
            type="button"
            onClick={onEdit}
            className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            title="Chỉnh sửa"
          >
            <Edit2 className="size-4" />
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={onSave}
              className="flex items-center gap-2 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm cursor-pointer"
            >
              <Check className="size-4" />
              Lưu
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="flex items-center gap-2 px-3 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 text-sm cursor-pointer"
            >
              <X className="size-4" />
              Hủy
            </button>
          </>
        )}
      </div>
    </div>
  );
});

const CustomerEditForm = memo(function CustomerEditForm({
  formData,
  onFieldChange,
}: {
  formData: CustomerFormData;
  onFieldChange: (field: keyof CustomerFormData, value: string | boolean) => void;
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <h3 className="text-lg font-semibold text-white mb-4">Thông tin liên hệ</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1" htmlFor="customerinfomanager-fullname">
                Họ và tên
              </label>
              <input
                aria-label="Nhập họ và tên"
                type="text"
                id="customerinfomanager-fullname"
                value={formData.fullName}
                onChange={(e) => onFieldChange("fullName", e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                placeholder="Nhập họ và tên"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1" htmlFor="customerinfomanager-phone">
                Số điện thoại
              </label>
              <input
                type="tel"
                inputMode="tel"
                id="customerinfomanager-phone"
                value={formData.phone}
                onChange={(e) => onFieldChange("phone", e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                placeholder="Để trống nếu chưa có"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1" htmlFor="customerinfomanager-messenger">
                Messenger ID
              </label>
              <input
                aria-label="Nhập Messenger ID"
                type="text"
                id="customerinfomanager-messenger"
                value={formData.messengerId}
                onChange={(e) => onFieldChange("messengerId", e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                placeholder="Link Facebook / Messenger hoặc ID"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1" htmlFor="customerinfomanager-zalo">
                Zalo ID
              </label>
              <input
                aria-label="Nhập Zalo ID"
                type="text"
                id="customerinfomanager-zalo"
                value={formData.zaloId}
                onChange={(e) => onFieldChange("zaloId", e.target.value)}
                className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
                placeholder="Nhập Zalo ID"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1" htmlFor="customerinfomanager-birthday">
                Ngày sinh
              </label>
              <input
                type="text"
                id="customerinfomanager-birthday"
                value={formData.birthday}
                onChange={(e) => onFieldChange("birthday", e.target.value)}
                className={`w-full px-3 py-2 bg-gray-700 border rounded-lg text-white ${
                  parseBirthday(formData.birthday) ? "border-gray-600" : "border-red-500"
                }`}
                placeholder="27/09 hoặc 27/09/1995"
              />
              {!parseBirthday(formData.birthday) && (
                <p className="mt-1 text-xs text-red-400">Gõ ngày/tháng, ví dụ 27/09 (năm không bắt buộc)</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <input
                aria-label="vip status"
                type="checkbox"
                id="vip-status"
                checked={formData.isVip}
                onChange={(e) => onFieldChange("isVip", e.target.checked)}
                className="rounded border-gray-600"
              />
              <label htmlFor="vip-status" className="text-sm text-gray-300">
                Khách hàng VIP
              </label>
            </div>
          </div>
        </div>
        <div>
          <h3 className="text-lg font-semibold text-white mb-4">Ghi chú</h3>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1" htmlFor="customerinfomanager-notes">
              Ghi chú khách hàng
            </label>
            <textarea
              aria-label="Nhập ghi chú về khách hàng"
              id="customerinfomanager-notes"
              value={formData.notes}
              onChange={(e) => onFieldChange("notes", e.target.value)}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white"
              placeholder="Nhập ghi chú về khách hàng"
              rows={6}
            />
          </div>
        </div>
      </div>
    </div>
  );
});

const ReadOnlyCustomerInfo = memo(function ReadOnlyCustomerInfo({ customer }: { customer: Customer }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div>
        <h3 className="text-lg font-semibold text-white mb-4">Thông tin liên hệ</h3>
        <div className="space-y-3">
          {mainPhone(customer) && <InfoRow icon={PHONE_ICON} value={mainPhone(customer)} label="Số điện thoại" />}
          {customer.messengerId && (
            <InfoRow icon={MESSAGE_ICON} value={customer.messengerId} label="Messenger" href={messengerUrl(customer.messengerId)} />
          )}
          {customer.zaloId && (
            <InfoRow icon={MESSAGE_ICON} value={customer.zaloId} label="Zalo" href={zaloUrl(customer.zaloId)} />
          )}
          {/* Always shown so a missing birthday is noticed; "Sửa" (pencil) is where it's typed */}
          <InfoRow
            icon={CALENDAR_ICON}
            value={(() => {
              if (!formatBirthday(customer)) return "Chưa nhập";
              const days = daysToBirthday(customer);
              const soon = days === 0 ? " · 🎂 hôm nay" : days != null && days <= 7 ? ` · 🎂 còn ${days} ngày` : "";
              const years = ageThisYear(customer);
              const age = years != null ? ` · ${years} tuổi` : "";
              return `${formatBirthday(customer)}${age}${soon}`;
            })()}
            label="Ngày sinh"
            valueClassName={formatBirthday(customer) ? "text-white" : "text-gray-500 italic"}
          />
          <InfoRow
            icon={SHIELD_ICON}
            value={customer.isVip ? "Khách hàng VIP" : "Khách hàng thường"}
            label="Phân loại"
            valueClassName={customer.isVip ? "text-yellow-400" : "text-white"}
          />
        </div>
      </div>
      <div>
        <h3 className="text-lg font-semibold text-white mb-4">Thông tin hệ thống</h3>
        <div className="space-y-3">
          <InfoRow icon={CALENDAR_ICON} value={formatDate(customer.createdAt)} label="Ngày tạo" />
          <InfoRow icon={CLOCK_ICON} value={formatDate(customer.updatedAt)} label="Cập nhật cuối" />
          <InfoRow icon={SHIELD_ICON} value={customer.createdByAdmin.username} label="Được tạo bởi" />
        </div>
      </div>
    </div>
  );
});

const CustomerNotes = memo(function CustomerNotes({ notes }: { notes?: string | null }) {
  if (!notes) return null;
  return (
    <div className="mt-6 pt-6 border-t border-gray-600">
      <h4 className="font-medium text-white mb-2">Ghi chú</h4>
      <p className="text-sm text-gray-300">{notes}</p>
    </div>
  );
});

export function CustomerInfoManager({
  customer,
  onCustomerUpdate,
}: CustomerInfoManagerProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<CustomerFormData>({
    fullName: customer.fullName || "",
    messengerId: customer.messengerId || "",
    zaloId: customer.zaloId || "",
    phone: mainPhone(customer),
    notes: customer.notes || "",
    isVip: customer.isVip || false,
    birthday: formatBirthday(customer),
  });


  const handleFieldChange = useCallback((
    field: keyof CustomerFormData,
    value: string | boolean
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  }, []);

  const handleEdit = useCallback(() => setIsEditing(true), []);

  const cancelEdit = useCallback(() => {
    setIsEditing(false);
    setFormData({
      fullName: customer.fullName || "",
      messengerId: customer.messengerId || "",
      zaloId: customer.zaloId || "",
      phone: mainPhone(customer),
      notes: customer.notes || "",
      isVip: customer.isVip || false,
      birthday: formatBirthday(customer),
    });
  }, [customer]);

  const handleUpdate = useCallback(async () => {
    const token = getAdminToken();
    if (!token) return;
    const birthday = parseBirthday(formData.birthday);
    if (!birthday) {
      toast.error("Ngày sinh chưa đúng, gõ dạng 27/09 hoặc 27/09/1995");
      return;
    }
    try {
      const response = await fetch(`/api/admin/customers/${customer.id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName: formData.fullName.trim(),
          messengerId: formData.messengerId.trim() || undefined,
          zaloId: formData.zaloId.trim() || undefined,
          // Sent only when changed; "" removes it
          ...(formData.phone.trim() !== mainPhone(customer) && { phoneNumber: formData.phone.trim() }),
          notes: formData.notes.trim() || undefined,
          isVip: formData.isVip,
          ...birthday,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to update customer");
      }
      onCustomerUpdate?.();
      setIsEditing(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Có lỗi xảy ra khi cập nhật thông tin khách hàng"
      );
    }
  }, [formData, customer, onCustomerUpdate]);

  return (
    <div className="bg-gray-800 rounded-lg border border-gray-700 p-6">
      <CustomerHeader
        customer={customer}
        isEditing={isEditing}
        onEdit={handleEdit}
        onSave={handleUpdate}
        onCancel={cancelEdit}
      />
      {isEditing ? (
        <CustomerEditForm formData={formData} onFieldChange={handleFieldChange} />
      ) : (
        <ReadOnlyCustomerInfo customer={customer} />
      )}
      {!isEditing && <CustomerNotes notes={customer.notes} />}
    </div>
  );
}
