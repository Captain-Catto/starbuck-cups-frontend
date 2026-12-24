"use client";

import { Save, X } from "lucide-react";

export interface AddressFormData {
  /** Người nhận at this address */
  recipientName: string;
  recipientPhone: string;
  streetAddress: string;
  ward: string;
  district: string;
  city: string;
  postalCode: string;
  /** Ghi chú for this address (shown in place of the old postal code field) */
  note: string;
  isDefault: boolean;
}

interface AddressFormProps {
  formData: AddressFormData;
  onChangeField: <K extends keyof AddressFormData>(
    key: K,
    value: AddressFormData[K]
  ) => void;
  errors: Record<string, string>;
  handleSave: () => void;
  handleCancel: () => void;
  title?: string;
  saveButtonLabel?: string;
}

export function AddressForm({
  formData,
  onChangeField,
  errors,
  handleSave,
  handleCancel,
  title,
  saveButtonLabel = "Lưu",
}: AddressFormProps) {
  return (
    <div className={title ? "p-4 border-2 border-dashed border-gray-600 rounded-lg" : ""}>
      {title && <h4 className="font-medium text-white mb-4">{title}</h4>}

      <div className="space-y-4">
        <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-[auto_1fr_1fr]">
          <div className="flex items-center md:pb-2">
            <label className="flex items-center gap-2 text-sm text-white cursor-pointer">
              <input
                aria-label="checkbox"
                type="checkbox"
                checked={formData.isDefault}
                onChange={(e) => onChangeField("isDefault", e.target.checked)}
                className="rounded border-gray-600 text-green-600 focus:ring-green-500"
              />
              Địa chỉ mặc định
            </label>
          </div>
          <div>
            <label className="block text-sm font-medium text-white mb-1" htmlFor="address-recipientName">
              Họ tên người nhận
            </label>
            <input
              type="text"
              value={formData.recipientName}
              onChange={(e) => onChangeField("recipientName", e.target.value)}
              className="w-full px-3 py-2 border bg-gray-700 text-white border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500"
              placeholder="Họ tên"
              id="address-recipientName"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-white mb-1" htmlFor="address-recipientPhone">
              SĐT người nhận
            </label>
            <input
              type="tel"
              inputMode="tel"
              value={formData.recipientPhone}
              onChange={(e) => onChangeField("recipientPhone", e.target.value)}
              className="w-full px-3 py-2 border bg-gray-700 text-white border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500"
              placeholder="Số điện thoại"
              id="address-recipientPhone"
            />
          </div>
        </div>

        <div>
          <label
            className="block text-sm font-medium text-white mb-1"
            htmlFor="address-streetAddress"
          >
            Địa chỉ
          </label>
          <input
            aria-label="Số nhà, tên đường"
            type="text"
            value={formData.streetAddress}
            onChange={(e) => onChangeField("streetAddress", e.target.value)}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 bg-gray-700 text-white ${
              errors.streetAddress ? "border-red-500" : "border-gray-600"
            }`}
            placeholder="Số nhà, tên đường"
            id="address-streetAddress"
          />
          {errors.streetAddress && (
            <p className="mt-1 text-sm text-red-600">{errors.streetAddress}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-white mb-1" htmlFor="address-note">
            Ghi chú
          </label>
          <input
            type="text"
            value={formData.note}
            onChange={(e) => onChangeField("note", e.target.value)}
            className="w-full px-3 py-2 border bg-gray-700 text-white border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500"
            placeholder="Ví dụ: quà sinh nhật cho bạn, giao giờ hành chính…"
            id="address-note"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 cursor-pointer"
          >
            <Save className="size-4" />
            {saveButtonLabel}
          </button>
          <button
            type="button"
            onClick={handleCancel}
            className="flex items-center gap-2 px-4 py-2 text-white bg-gray-600 border border-gray-500 rounded-lg hover:bg-gray-500 cursor-pointer"
          >
            <X className="size-4" />
            Hủy
          </button>
        </div>
      </div>
    </div>
  );
}
