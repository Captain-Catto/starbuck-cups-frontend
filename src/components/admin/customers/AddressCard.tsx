"use client";

import { Edit, Trash2, MapPin, Copy } from "lucide-react";
import { toast } from "sonner";

export interface Address {
  id: string;
  customerId: string;
  addressLine?: string; // From backend
  streetAddress?: string; // From frontend
  recipientName?: string | null;
  recipientPhone?: string | null;
  ward?: string;
  district?: string;
  city: string;
  postalCode?: string;
  note?: string | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

interface AddressCardProps {
  address: Address;
  isEditing: boolean;
  actionLoading: string | null;
  handleSetDefault: (addressId: string) => void;
  handleStartEdit: (address: Address) => void;
  showDeleteConfirm: (addressId: string) => void;
}

export function AddressCard({
  address,
  isEditing,
  actionLoading,
  handleSetDefault,
  handleStartEdit,
  showDeleteConfirm,
}: AddressCardProps) {
  return (
    <div
      className={`p-4 rounded-lg border-2 ${
        address.isDefault
          ? "border-green-600 bg-green-900/20"
          : "border-gray-600 bg-gray-700"
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <MapPin className="size-4 text-gray-400" />
          <span className="font-medium text-white">
            {address.isDefault ? "Địa chỉ chính" : "Địa chỉ phụ"}
          </span>
          {address.isDefault && (
            <span className="px-2 py-1 text-xs bg-green-600 text-white rounded-full">
              Mặc định
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              // Three lines to paste into a shipping app or chat: họ tên, SĐT, địa chỉ
              // Only the one address box; old Phường / Quận / Tỉnh values are not shown or copied any more
              const place = [address.addressLine || address.streetAddress]
                .map((v) => v?.trim())
                .filter(Boolean)
                .join(", ");
              const text = [address.recipientName, address.recipientPhone, place]
                .map((v) => v?.trim())
                .filter(Boolean)
                .join("\n");
              navigator.clipboard.writeText(text).then(
                () => toast.success("Đã copy họ tên, SĐT và địa chỉ"),
                () => toast.error("Không copy được")
              );
            }}
            className="flex items-center gap-1 rounded-md border border-gray-500 px-2 py-0.5 text-xs text-gray-200 hover:bg-gray-600"
            title="Copy họ tên, SĐT, địa chỉ (mỗi thứ một dòng)"
          >
            <Copy className="size-3.5" />
            Copy
          </button>
        </div>
        <div className="flex items-center gap-2">
          {!address.isDefault && !isEditing && (
            <button
              type="button"
              onClick={() => handleSetDefault(address.id)}
              disabled={actionLoading === `default-${address.id}`}
              className="px-3 py-1 text-xs text-green-600 border border-green-600 rounded-lg hover:bg-green-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
            >
              {actionLoading === `default-${address.id}` && (
                <div className="animate-spin rounded-full size-3 border-b-2 border-green-600"></div>
              )}
              Đặt làm mặc định
            </button>
          )}
          {isEditing && (
            <>
              <button
                type="button"
                onClick={() => handleStartEdit(address)}
                className="p-2 text-blue-400 hover:text-blue-600 hover:bg-blue-100 rounded-lg"
              >
                <Edit className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => showDeleteConfirm(address.id)}
                className="p-2 text-red-400 hover:text-red-600 hover:bg-red-100 rounded-lg"
              >
                <Trash2 className="size-4" />
              </button>
            </>
          )}
        </div>
      </div>
      <div className="text-sm text-gray-300">
        {(address.recipientName || address.recipientPhone) && (
          <div className="mb-1 text-white">
            {[address.recipientName, address.recipientPhone].filter(Boolean).join(" · ")}
          </div>
        )}
        <div className="font-medium">
          {address.addressLine || address.streetAddress}
        </div>
        {address.note && <div className="text-gray-400">Ghi chú: {address.note}</div>}
        {address.postalCode && (
          <div className="text-gray-400">
            Mã bưu điện: {address.postalCode}
          </div>
        )}
      </div>
    </div>
  );
}
