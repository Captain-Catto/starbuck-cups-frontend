"use client";

import {
  useState,
  useEffect,
  useCallback,
  useRef,
  useReducer,
  type Dispatch,
  type SetStateAction,
} from "react";
import { toast } from "sonner";
import { useAppSelector } from "@/store";
import { invalidateOrderDependentCaches } from "@/lib/adminCacheInvalidation";
import { getAdminToken } from "@/lib/admin-token";

// ─── Shared types ─────────────────────────────────────────────────────────────

export interface OrderDetailFullData {
  id: string;
  orderNumber: string;
  customer: {
    id: string;
    fullName?: string;
    email?: string;
    messengerId?: string;
    customerPhones?: Array<{ id: string; phoneNumber: string; isMain: boolean }>;
  };
  orderType: "PRODUCT" | "CUSTOM";
  status: string;
  totalAmount: string;
  originalShippingCost: string;
  shippingDiscount: string;
  shippingCost: string;
  customDescription?: string;
  deliveryAddress?: {
    city?: string;
    district?: string;
    addressLine?: string;
    postalCode?: string;
  };
  notes?: string;
  items?: Array<{
    id: string;
    orderId: string;
    productId: string;
    quantity: number;
    productSnapshot: {
      id: string;
      name: string;
      slug: string;
      color: { id: string; name: string; hexCode: string };
      images: Array<{ url: string; order: number }>;
      capacity: { id: string; name: string; volumeMl: number };
      category: { id: string; name: string; slug: string };
      unitPrice: number;
      capturedAt: string;
      description: string;
      colors?: Array<{ id: string; name: string; hexCode?: string }>;
      categories?: Array<{ id: string; name: string; slug?: string }>;
    };
    product: { id: string; name: string; slug: string; isActive: boolean };
  }>;
  _count?: { items: number };
  createdAt: string;
  updatedAt: string;
  confirmedAt?: string;
  completedAt?: string;
}

export interface EditableOrderData {
  deliveryAddress?: {
    addressLine?: string;
    district?: string;
    city?: string;
    postalCode?: string;
  };
  originalShippingCost: string;
  shippingDiscount: string;
  shippingCost: string;
  totalAmount?: string;
  notes?: string;
  items?: Array<{
    productId: string;
    quantity: number;
    unitPrice?: number;
    requestedColor?: string;
    updateBasePrice?: boolean;
  }>;
}

export interface SelectableProduct {
  id: string;
  name: string;
  slug: string;
  description: string;
  stockQuantity: number;
  unitPrice: number;
  color: { id: string; name: string; hexCode: string };
  capacity: { id: string; name: string; volumeMl: number };
  category: { id: string; name: string; slug: string };
  productImages: Array<{ url: string; order: number }>;
  isActive: boolean;
  productColors?: Array<{ color: { id: string; name: string; hexCode: string } }>;
}

// ─── Module-scope helpers ─────────────────────────────────────────────────────

export const isFreeShipping = (orderData: OrderDetailFullData) =>
  Number(orderData.shippingDiscount) === Number(orderData.originalShippingCost);

const viCurrencyFormatter = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
export const formatCurrency = (amount: string | number) =>
  viCurrencyFormatter.format(typeof amount === "string" ? Number(amount) : amount);

export const formatDate = (dateString: string, dateOnly = false) =>
  new Date(dateString).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit", month: "2-digit", year: "numeric",
    ...(dateOnly ? {} : { hour: "2-digit", minute: "2-digit" }),
  });

const initialEditableOrderData: EditableOrderData = {
  deliveryAddress: {},
  originalShippingCost: "0",
  shippingDiscount: "0",
  shippingCost: "0",
  totalAmount: "0",
  notes: "",
  items: [],
};

function getEditableOrderData(order: OrderDetailFullData): EditableOrderData {
  return {
    deliveryAddress: order.deliveryAddress || {},
    originalShippingCost: order.originalShippingCost || "0",
    shippingDiscount: order.shippingDiscount || "0",
    shippingCost: order.shippingCost || "0",
    totalAmount: order.totalAmount || "0",
    notes: order.notes || "",
    items:
      order.items?.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.productSnapshot.unitPrice,
      })) || [],
  };
}

interface OrderEditState {
  order: OrderDetailFullData | null;
  loading: boolean;
  saving: boolean;
  editData: EditableOrderData;
}

type OrderEditAction =
  | { type: "FETCH_START" }
  | { type: "FETCH_SUCCESS"; order: OrderDetailFullData }
  | { type: "FETCH_ERROR" }
  | { type: "SAVE_START" }
  | { type: "SAVE_FINISH" }
  | { type: "SET_ORDER"; order: OrderDetailFullData }
  | { type: "SET_EDIT_DATA"; value: SetStateAction<EditableOrderData> };

const initialOrderEditState: OrderEditState = {
  order: null,
  loading: true,
  saving: false,
  editData: initialEditableOrderData,
};

function orderEditReducer(
  state: OrderEditState,
  action: OrderEditAction
): OrderEditState {
  switch (action.type) {
    case "FETCH_START":
      return { ...state, loading: true };
    case "FETCH_SUCCESS":
      return {
        ...state,
        order: action.order,
        editData: getEditableOrderData(action.order),
        loading: false,
      };
    case "FETCH_ERROR":
      return { ...state, order: null, loading: false };
    case "SAVE_START":
      return { ...state, saving: true };
    case "SAVE_FINISH":
      return { ...state, saving: false };
    case "SET_ORDER":
      return { ...state, order: action.order };
    case "SET_EDIT_DATA":
      return {
        ...state,
        editData:
          typeof action.value === "function"
            ? action.value(state.editData)
            : action.value,
      };
    default:
      return state;
  }
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useOrderDetailEdit(orderId: string) {

  const [orderState, dispatchOrder] = useReducer(
    orderEditReducer,
    initialOrderEditState
  );
  const { order, loading, saving, editData } = orderState;

  const setEditData: Dispatch<SetStateAction<EditableOrderData>> = useCallback(
    (value) => {
      dispatchOrder({ type: "SET_EDIT_DATA", value });
    },
    []
  );

  const [products, setProducts] = useState<SelectableProduct[]>([]);
  const [showProductSelector, setShowProductSelector] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productPrices, setProductPrices] = useState<Record<string, string>>({});
  const [productQuantities, setProductQuantities] = useState<Record<string, number>>({});
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<SelectableProduct | null>(null);

  const showProductSelectorRef = useRef(showProductSelector);
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { showProductSelectorRef.current = showProductSelector; }, [showProductSelector]);

  // Server already filters by search; expose products directly.
  const filteredProducts = products;

  // ─── Fetch ────────────────────────────────────────────────────────────────

  // react-doctor-disable-next-line react-doctor/no-fetch-in-effect -- no react-query/SWR in this project; fetch-on-mount with token guard is the established pattern
  useEffect(() => {
    if (!getAdminToken()) return;

    const fetchOrder = async () => {
      dispatchOrder({ type: "FETCH_START" });
      try {
        const response = await fetch(`/api/admin/orders/${orderId}`, {
          headers: { Authorization: `Bearer ${getAdminToken()}`, "Content-Type": "application/json" },
        });
        const data = await response.json();

        if (data.success) {
          dispatchOrder({ type: "FETCH_SUCCESS", order: data.data });
        } else {
          dispatchOrder({ type: "FETCH_ERROR" });
        }
      } catch {
        dispatchOrder({ type: "FETCH_ERROR" });
      }
    };

    fetchOrder();
  }, [orderId]);

  // ─── Save ─────────────────────────────────────────────────────────────────

  const saveChanges = async () => {
    if (!order || !getAdminToken()) return;

    dispatchOrder({ type: "SAVE_START" });
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${getAdminToken()}`, "Content-Type": "application/json" },
        body: JSON.stringify(editData),
      });
      const data = await response.json();

      if (data.success) {
        invalidateOrderDependentCaches();
        dispatchOrder({ type: "SET_ORDER", order: data.data });
        toast.success("Đơn hàng đã được cập nhật thành công!");
      } else {
        if (data.error?.code === "ORDER_NOT_EDITABLE") {
          toast.error("Đơn hàng chỉ có thể chỉnh sửa khi ở trạng thái 'Chờ xử lý' hoặc 'Đã xác nhận'");
        } else if (data.error?.code === "VALIDATION_ERROR") {
          toast.error("Dữ liệu nhập vào không hợp lệ. Vui lòng kiểm tra lại!");
        } else {
          toast.error(data.message || "Có lỗi xảy ra khi cập nhật đơn hàng");
        }
      }
    } catch {
      toast.error("Có lỗi xảy ra khi cập nhật đơn hàng");
    } finally {
      dispatchOrder({ type: "SAVE_FINISH" });
    }
  };

  // ─── Edit helpers ─────────────────────────────────────────────────────────

  const updateEditData = (field: keyof EditableOrderData, value: string | number) => {
    setEditData((prev) => ({ ...prev, [field]: value }));
  };

  const updateAddress = (field: string, value: string) => {
    setEditData((prev) => ({
      ...prev,
      deliveryAddress: { ...prev.deliveryAddress, [field]: value },
    }));
  };

  const updateItemQuantity = (index: number, quantity: number) => {
    if (quantity < 1) return;
    setEditData((prev) => ({
      ...prev,
      items: (prev.items || []).map((item, i) => (i === index ? { ...item, quantity } : item)),
    }));
  };

  const updateItemPrice = (index: number, unitPrice: number) => {
    if (unitPrice < 0) return;
    setEditData((prev) => ({
      ...prev,
      items: (prev.items || []).map((item, i) => (i === index ? { ...item, unitPrice } : item)),
    }));
  };

  const removeItem = (index: number) => {
    setEditData((prev) => ({
      ...prev,
      items: (prev.items || []).filter((_, i) => i !== index),
    }));
  };

  const calculateUpdatedTotal = () => {
    if (!order) return 0;
    if (!editData.items || editData.items.length === 0) return Number(order.totalAmount || 0);
    return editData.items.reduce((sum, item) => sum + item.quantity * (item.unitPrice || 0), 0);
  };

  // ─── Product selector ─────────────────────────────────────────────────────

  const fetchProducts = useCallback(async (search = "") => {
    if (!getAdminToken()) return;
    setLoadingProducts(true);
    try {
      const params = new URLSearchParams({ limit: "50" });
      if (search) params.set("search", search);
      const response = await fetch(`/api/admin/products?${params}`, {
        headers: { Authorization: `Bearer ${getAdminToken()}`, "Content-Type": "application/json" },
      });
      const data = await response.json();
      if (data.success && data.data?.items) {
        setProducts(
          data.data.items.filter((p: SelectableProduct) => p.stockQuantity > 0 && p.isActive)
        );
      }
    } catch {
      toast.error("Có lỗi khi tải danh sách sản phẩm");
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  // Debounce searchTerm → refetch from server while selector is open
  useEffect(() => {
    if (!showProductSelectorRef.current) return;
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      fetchProducts(searchTerm);
    }, 300);
    return () => {
      const timer = searchDebounceRef.current;
      if (timer) clearTimeout(timer);
    };
  }, [searchTerm, fetchProducts]);

  const addProduct = (product: SelectableProduct, quantity = 1, customPrice?: number) => {
    const finalPrice = customPrice !== undefined ? customPrice : product.unitPrice;

    if (!finalPrice || finalPrice <= 0) {
      toast.error("Giá sản phẩm không hợp lệ");
      return;
    }

    const existingIndex = editData.items?.findIndex((item) => item.productId === product.id);
    if (existingIndex !== undefined && existingIndex >= 0) {
      updateItemQuantity(existingIndex, (editData.items?.[existingIndex]?.quantity || 0) + quantity);
    } else {
      setEditData((prev) => ({
        ...prev,
        items: [...(prev.items || []), { productId: product.id, quantity, unitPrice: finalPrice }],
      }));
    }

    setProductPrices((prev) => { const next = { ...prev }; delete next[product.id]; return next; });
    setProductQuantities((prev) => { const next = { ...prev }; delete next[product.id]; return next; });
    setShowProductSelector(false);

    toast.success(
      customPrice
        ? `Đã thêm ${product.name} với giá tùy chỉnh ${formatCurrency(finalPrice)}`
        : `Đã thêm ${product.name} với giá ${formatCurrency(finalPrice)}`
    );
  };

  return {
    order, loading, saving,
    editData, setEditData,
    products, filteredProducts,
    showProductSelector, setShowProductSelector,
    loadingProducts,
    productPrices, setProductPrices,
    productQuantities, setProductQuantities,
    searchTerm, setSearchTerm,
    selectedProduct, setSelectedProduct,
    saveChanges,
    updateEditData, updateAddress,
    updateItemQuantity, updateItemPrice, removeItem,
    calculateUpdatedTotal,
    fetchProducts, addProduct,
    isFreeShipping, formatCurrency, formatDate,
  };
}
