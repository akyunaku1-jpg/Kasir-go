"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  ArrowLeft,
  Search,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  X,
  Package,
  Star,
  ImageIcon,
  Tag,
  AlertTriangle,
} from "lucide-react";
import { useAuthStore } from "@/store";
import {
  fetchAllMenuItems,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
  MenuItemPayload,
} from "@/store";
import { useToastStore } from "@/components/Toast";
import { MenuItem, MenuItemSize } from "@/lib/types";
import { formatRupiah, cn } from "@/lib/utils";
import { Skeleton } from "@/components/Skeleton";

type ModalMode = "add" | "edit" | null;

const EMPTY_FORM: MenuItemPayload = {
  name: "",
  price: 0,
  description: "",
  image: "",
  category: "",
  rating: 4.5,
  variants: [],
  sizes: [],
  is_active: true,
};

export default function AdminProductsPage() {
  const router = useRouter();
  const { isLoggedIn, profile } = useAuthStore();
  const addToast = useToastStore((s) => s.addToast);

  const [items, setItems] = useState<MenuItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "inactive">("all");

  // Modal state
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<MenuItemPayload>(EMPTY_FORM);
  const [variantInput, setVariantInput] = useState("");
  const [sizeInput, setSizeInput] = useState("");
  const [sizeExtraInput, setSizeExtraInput] = useState("");
  const [saving, setSaving] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<MenuItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadItems = useCallback(async () => {
    try {
      const data = await fetchAllMenuItems();
      setItems(data);
    } catch {
      addToast("Failed to load products", "error");
    } finally {
      setIsLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    if (!isLoggedIn) {
      router.replace("/");
      return;
    }
    if (profile && profile.role !== "Owner") {
      addToast("Access denied. Owner role required.", "error");
      router.replace("/profile");
      return;
    }
    loadItems();
  }, [isLoggedIn, profile, router, addToast, loadItems]);

  const categories = useMemo(() => {
    const cats = [...new Set(items.map((i) => i.category))].sort();
    return ["All", ...cats];
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch =
        search === "" ||
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.description.toLowerCase().includes(search.toLowerCase());
      const matchesCategory =
        filterCategory === "All" || item.category === filterCategory;
      const matchesStatus =
        filterStatus === "all" ||
        (filterStatus === "active" && item.is_active) ||
        (filterStatus === "inactive" && !item.is_active);
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [search, filterCategory, filterStatus, items]);

  const openAddModal = () => {
    setForm(EMPTY_FORM);
    setVariantInput("");
    setSizeInput("");
    setSizeExtraInput("");
    setEditingId(null);
    setModalMode("add");
  };

  const openEditModal = (item: MenuItem) => {
    setForm({
      name: item.name,
      price: item.price,
      description: item.description,
      image: item.image,
      category: item.category,
      rating: item.rating,
      variants: item.variants,
      sizes: item.sizes ?? [],
      is_active: item.is_active,
    });
    setVariantInput("");
    setSizeInput("");
    setSizeExtraInput("");
    setEditingId(item.id);
    setModalMode("edit");
  };

  const closeModal = () => {
    setModalMode(null);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setVariantInput("");
    setSizeInput("");
    setSizeExtraInput("");
  };

  const handleAddVariant = () => {
    const v = variantInput.trim();
    if (v && !form.variants.includes(v)) {
      setForm((f) => ({ ...f, variants: [...f.variants, v] }));
    }
    setVariantInput("");
  };

  const handleRemoveVariant = (variant: string) => {
    setForm((f) => ({ ...f, variants: f.variants.filter((v) => v !== variant) }));
  };

  const handleAddSize = () => {
    const name = sizeInput.trim();
    const extra = parseInt(sizeExtraInput) || 0;
    if (name && !form.sizes.some((s) => s.name === name)) {
      setForm((f) => ({ ...f, sizes: [...f.sizes, { name, extra_price: extra }] }));
    }
    setSizeInput("");
    setSizeExtraInput("");
  };

  const handleRemoveSize = (sizeName: string) => {
    setForm((f) => ({ ...f, sizes: f.sizes.filter((s) => s.name !== sizeName) }));
  };

  const validateForm = (): string | null => {
    if (!form.name.trim()) return "Product name is required";
    if (form.price <= 0) return "Price must be greater than 0";
    if (!form.description.trim()) return "Description is required";
    if (!form.image.trim()) return "Image URL is required";
    if (!form.category.trim()) return "Category is required";
    if (form.variants.length === 0) return "At least one variant is required";
    if (form.rating < 0 || form.rating > 5) return "Rating must be between 0 and 5";
    return null;
  };

  const handleSave = async () => {
    const error = validateForm();
    if (error) {
      addToast(error, "error");
      return;
    }

    setSaving(true);
    try {
      if (modalMode === "add") {
        const result = await createMenuItem(form);
        if (!result.success) throw new Error(result.error);
        addToast("Product created successfully", "success");
      } else if (modalMode === "edit" && editingId) {
        const result = await updateMenuItem(editingId, form);
        if (!result.success) throw new Error(result.error);
        addToast("Product updated successfully", "success");
      }
      closeModal();
      setIsLoading(true);
      await loadItems();
    } catch (err) {
      addToast(err instanceof Error ? err.message : "Failed to save product", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: MenuItem) => {
    const result = await updateMenuItem(item.id, { is_active: !item.is_active });
    if (result.success) {
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, is_active: !i.is_active } : i))
      );
      addToast(
        `${item.name} ${item.is_active ? "deactivated" : "activated"}`,
        "success"
      );
    } else {
      addToast(result.error || "Failed to update status", "error");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const result = await deleteMenuItem(deleteTarget.id);
    if (result.success) {
      setItems((prev) => prev.filter((i) => i.id !== deleteTarget.id));
      addToast(`${deleteTarget.name} deleted`, "success");
    } else {
      addToast(result.error || "Failed to delete product", "error");
    }
    setDeleting(false);
    setDeleteTarget(null);
  };

  const activeCount = items.filter((i) => i.is_active).length;
  const inactiveCount = items.length - activeCount;

  return (
    <div className="min-h-dvh bg-cafe-ivory">
      {/* Header */}
      <div className="sticky-header">
        <div className="px-4 pt-4 pb-3">
          <div className="flex items-center gap-3 mb-3">
            <button
              onClick={() => router.back()}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-secondary hover:bg-secondary-dark transition-colors"
            >
              <ArrowLeft size={18} className="text-cafe-text" />
            </button>
            <div className="flex-1">
              <h1 className="text-lg font-extrabold text-cafe-text">
                Manage Products
              </h1>
              <p className="text-[11px] text-cafe-muted">
                {items.length} products &middot; {activeCount} active &middot;{" "}
                {inactiveCount} inactive
              </p>
            </div>
            <button
              onClick={openAddModal}
              className="w-10 h-10 flex items-center justify-center rounded-full bg-primary text-white hover:bg-primary-dark active:scale-90 transition-all shadow-sm"
            >
              <Plus size={20} strokeWidth={2.5} />
            </button>
          </div>

          {/* Search */}
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-cafe-muted"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="input-field pl-9 py-2.5 text-sm"
            />
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-2 px-4 pb-3 overflow-x-auto no-scrollbar">
          {/* Status filter */}
          {(["all", "active", "inactive"] as const).map((status) => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200",
                filterStatus === status
                  ? "bg-primary text-white shadow-sm"
                  : "bg-secondary text-cafe-muted hover:bg-secondary-dark"
              )}
            >
              {status === "all"
                ? "All Status"
                : status === "active"
                  ? "Active"
                  : "Inactive"}
            </button>
          ))}
          <div className="w-px bg-cafe-border/50 mx-1 self-stretch" />
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200",
                filterCategory === cat
                  ? "bg-accent text-white shadow-sm"
                  : "bg-secondary text-cafe-muted hover:bg-secondary-dark"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Product List */}
      <div className="page-content pt-3 pb-24">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="card flex items-center gap-3">
                <Skeleton className="w-16 h-16 rounded-btn flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-cafe-muted animate-fade-in">
            <Package size={48} strokeWidth={1.5} className="mb-3 opacity-40" />
            <p className="font-semibold">No products found</p>
            <p className="text-xs mt-1">Try a different search or filter</p>
          </div>
        ) : (
          <div className="space-y-3 stagger-children">
            {filteredItems.map((item) => (
              <ProductCard
                key={item.id}
                item={item}
                onEdit={() => openEditModal(item)}
                onToggle={() => handleToggleActive(item)}
                onDelete={() => setDeleteTarget(item)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {modalMode && (
        <ProductModal
          mode={modalMode}
          form={form}
          setForm={setForm}
          variantInput={variantInput}
          setVariantInput={setVariantInput}
          onAddVariant={handleAddVariant}
          onRemoveVariant={handleRemoveVariant}
          sizeInput={sizeInput}
          setSizeInput={setSizeInput}
          sizeExtraInput={sizeExtraInput}
          setSizeExtraInput={setSizeExtraInput}
          onAddSize={handleAddSize}
          onRemoveSize={handleRemoveSize}
          onSave={handleSave}
          onClose={closeModal}
          saving={saving}
          existingCategories={categories.filter((c) => c !== "All")}
        />
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <DeleteConfirmModal
          item={deleteTarget}
          onConfirm={handleDelete}
          onClose={() => setDeleteTarget(null)}
          deleting={deleting}
        />
      )}
    </div>
  );
}

// ============================================================
// Product Card
// ============================================================

function ProductCard({
  item,
  onEdit,
  onToggle,
  onDelete,
}: {
  item: MenuItem;
  onEdit: () => void;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const [imgLoaded, setImgLoaded] = useState(false);

  return (
    <div
      className={cn(
        "card flex items-start gap-3 transition-opacity",
        !item.is_active && "opacity-60"
      )}
    >
      {/* Thumbnail */}
      <div className="relative w-16 h-16 rounded-btn overflow-hidden flex-shrink-0 bg-secondary">
        {item.image ? (
          <Image
            src={item.image}
            alt={item.name}
            fill
            sizes="64px"
            className={cn(
              "object-cover transition-opacity duration-300",
              imgLoaded ? "opacity-100" : "opacity-0"
            )}
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgLoaded(false)}
          />
        ) : null}
        {!imgLoaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-secondary text-cafe-muted">
            <span className="text-lg">🍽️</span>
          </div>
        )}
        {!item.is_active && (
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <EyeOff size={14} className="text-white" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-bold text-sm text-cafe-text truncate">
              {item.name}
            </h3>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-secondary text-cafe-muted">
                {item.category}
              </span>
              <span className="flex items-center gap-0.5 text-[10px] text-amber-500">
                <Star size={10} fill="currentColor" />
                {item.rating}
              </span>
              {item.is_active ? (
                <span className="text-[10px] font-semibold text-cafe-success">
                  Active
                </span>
              ) : (
                <span className="text-[10px] font-semibold text-red-400">
                  Inactive
                </span>
              )}
            </div>
          </div>
          <span className="font-bold text-sm text-primary whitespace-nowrap">
            {formatRupiah(item.price)}
          </span>
        </div>

        <p className="text-[11px] text-cafe-muted mt-1 line-clamp-1">
          {item.description}
        </p>

        {/* Variants & Sizes */}
        <div className="flex flex-wrap gap-1 mt-1.5">
          {item.variants.map((v) => (
            <span
              key={v}
              className="text-[9px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-semibold"
            >
              {v}
            </span>
          ))}
          {(item.sizes ?? []).map((s: MenuItemSize) => (
            <span
              key={s.name}
              className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 font-semibold"
            >
              {s.name}{s.extra_price > 0 ? ` +${formatRupiah(s.extra_price)}` : ""}
            </span>
          ))}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 mt-2">
          <button
            onClick={onEdit}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-btn text-[11px] font-semibold bg-secondary text-cafe-text hover:bg-secondary-dark transition-colors"
          >
            <Pencil size={12} /> Edit
          </button>
          <button
            onClick={onToggle}
            className={cn(
              "flex items-center gap-1 px-2.5 py-1.5 rounded-btn text-[11px] font-semibold transition-colors",
              item.is_active
                ? "bg-amber-50 text-amber-600 hover:bg-amber-100 dark:bg-amber-500/10 dark:hover:bg-amber-500/20"
                : "bg-cafe-success/10 text-cafe-success hover:bg-cafe-success/20"
            )}
          >
            {item.is_active ? (
              <>
                <EyeOff size={12} /> Deactivate
              </>
            ) : (
              <>
                <Eye size={12} /> Activate
              </>
            )}
          </button>
          <button
            onClick={onDelete}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-btn text-[11px] font-semibold bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
          >
            <Trash2 size={12} /> Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// Product Modal (Add / Edit)
// ============================================================

function ProductModal({
  mode,
  form,
  setForm,
  variantInput,
  setVariantInput,
  onAddVariant,
  onRemoveVariant,
  sizeInput,
  setSizeInput,
  sizeExtraInput,
  setSizeExtraInput,
  onAddSize,
  onRemoveSize,
  onSave,
  onClose,
  saving,
  existingCategories,
}: {
  mode: "add" | "edit";
  form: MenuItemPayload;
  setForm: React.Dispatch<React.SetStateAction<MenuItemPayload>>;
  variantInput: string;
  setVariantInput: (v: string) => void;
  onAddVariant: () => void;
  onRemoveVariant: (v: string) => void;
  sizeInput: string;
  setSizeInput: (v: string) => void;
  sizeExtraInput: string;
  setSizeExtraInput: (v: string) => void;
  onAddSize: () => void;
  onRemoveSize: (s: string) => void;
  onSave: () => void;
  onClose: () => void;
  saving: boolean;
  existingCategories: string[];
}) {
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 animate-fade-in"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-[480px] max-h-[90dvh] bg-cafe-card rounded-t-[24px] animate-slide-up overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-cafe-border/30">
          <h2 className="text-lg font-extrabold text-cafe-text">
            {mode === "add" ? "Add Product" : "Edit Product"}
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-secondary hover:bg-secondary-dark transition-colors"
          >
            <X size={16} className="text-cafe-muted" />
          </button>
        </div>

        {/* Form */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Image Preview */}
          {form.image && (
            <div className="relative w-full h-40 rounded-btn overflow-hidden bg-secondary">
              <Image
                src={form.image}
                alt="Preview"
                fill
                sizes="480px"
                className="object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
            </div>
          )}

          {/* Name */}
          <div>
            <label className="text-xs font-bold text-cafe-text mb-1 block">
              Product Name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Cappuccino"
              className="input-field text-sm"
            />
          </div>

          {/* Price */}
          <div>
            <label className="text-xs font-bold text-cafe-text mb-1 block">
              Price (Rp)
            </label>
            <input
              type="number"
              value={form.price || ""}
              onChange={(e) =>
                setForm((f) => ({ ...f, price: parseInt(e.target.value) || 0 }))
              }
              placeholder="e.g. 28000"
              className="input-field text-sm"
              min={0}
            />
          </div>

          {/* Description */}
          <div>
            <label className="text-xs font-bold text-cafe-text mb-1 block">
              Description
            </label>
            <textarea
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({ ...f, description: e.target.value }))
              }
              placeholder="Describe the product..."
              className="input-field text-sm min-h-[80px] resize-none"
              rows={3}
            />
          </div>

          {/* Image URL */}
          <div>
            <label className="text-xs font-bold text-cafe-text mb-1 flex items-center gap-1">
              <ImageIcon size={12} /> Image URL
            </label>
            <input
              type="text"
              value={form.image}
              onChange={(e) => setForm((f) => ({ ...f, image: e.target.value }))}
              placeholder="https://... or /images/filename.png"
              className="input-field text-sm"
            />
          </div>

          {/* Category */}
          <div className="relative">
            <label className="text-xs font-bold text-cafe-text mb-1 flex items-center gap-1">
              <Tag size={12} /> Category
            </label>
            <input
              type="text"
              value={form.category}
              onChange={(e) =>
                setForm((f) => ({ ...f, category: e.target.value }))
              }
              onFocus={() => setShowCategoryDropdown(true)}
              onBlur={() => setTimeout(() => setShowCategoryDropdown(false), 150)}
              placeholder="e.g. Coffee, Tea, Pastry"
              className="input-field text-sm"
            />
            {showCategoryDropdown && existingCategories.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-cafe-card border border-cafe-border rounded-btn shadow-lg z-10 max-h-32 overflow-y-auto">
                {existingCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setForm((f) => ({ ...f, category: cat }));
                      setShowCategoryDropdown(false);
                    }}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-secondary transition-colors text-cafe-text"
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Rating */}
          <div>
            <label className="text-xs font-bold text-cafe-text mb-1 flex items-center gap-1">
              <Star size={12} /> Rating (0-5)
            </label>
            <input
              type="number"
              value={form.rating}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  rating: Math.min(5, Math.max(0, parseFloat(e.target.value) || 0)),
                }))
              }
              className="input-field text-sm"
              min={0}
              max={5}
              step={0.1}
            />
          </div>

          {/* Variants */}
          <div>
            <label className="text-xs font-bold text-cafe-text mb-1 block">
              Variants
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={variantInput}
                onChange={(e) => setVariantInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    onAddVariant();
                  }
                }}
                placeholder="e.g. Hot, Iced, Large"
                className="input-field text-sm flex-1"
              />
              <button
                type="button"
                onClick={onAddVariant}
                className="px-3 py-2 rounded-btn bg-primary text-white text-sm font-semibold hover:bg-primary-dark transition-colors flex-shrink-0"
              >
                Add
              </button>
            </div>
            {form.variants.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {form.variants.map((v) => (
                  <span
                    key={v}
                    className="flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-primary/10 text-primary font-semibold"
                  >
                    {v}
                    <button
                      type="button"
                      onClick={() => onRemoveVariant(v)}
                      className="hover:text-red-400 transition-colors"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Sizes with pricing (optional, for drinks) */}
          <div>
            <label className="text-xs font-bold text-cafe-text mb-1 block">
              Sizes <span className="text-cafe-muted font-normal">(optional, for drinks — base price = smallest size)</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={sizeInput}
                onChange={(e) => setSizeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    onAddSize();
                  }
                }}
                placeholder="Size name"
                className="input-field text-sm flex-1"
              />
              <input
                type="number"
                value={sizeExtraInput}
                onChange={(e) => setSizeExtraInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    onAddSize();
                  }
                }}
                placeholder="+ Rp"
                className="input-field text-sm w-24"
                min={0}
              />
              <button
                type="button"
                onClick={onAddSize}
                className="px-3 py-2 rounded-btn bg-amber-500 text-white text-sm font-semibold hover:bg-amber-600 transition-colors flex-shrink-0"
              >
                Add
              </button>
            </div>
            {form.sizes.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {form.sizes.map((s) => (
                  <span
                    key={s.name}
                    className="flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-amber-500/10 text-amber-600 font-semibold"
                  >
                    {s.name}{s.extra_price > 0 ? ` +${formatRupiah(s.extra_price)}` : ""}
                    <button
                      type="button"
                      onClick={() => onRemoveSize(s.name)}
                      className="hover:text-red-400 transition-colors"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Active Toggle */}
          <div className="flex items-center justify-between p-3 rounded-btn bg-secondary">
            <div>
              <p className="text-sm font-bold text-cafe-text">Active Status</p>
              <p className="text-[11px] text-cafe-muted">
                {form.is_active
                  ? "Visible to cashiers on the menu"
                  : "Hidden from the menu"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, is_active: !f.is_active }))}
              className={cn(
                "relative w-12 h-7 rounded-full transition-colors duration-200",
                form.is_active ? "bg-primary" : "bg-cafe-border"
              )}
            >
              <span
                className={cn(
                  "absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow transition-transform duration-200",
                  form.is_active && "translate-x-5"
                )}
              />
            </button>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-4 border-t border-cafe-border/30 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-btn text-sm font-bold text-cafe-muted bg-secondary hover:bg-secondary-dark transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onSave}
            disabled={saving}
            className="flex-1 py-3 rounded-btn text-sm font-bold text-white bg-primary hover:bg-primary-dark disabled:opacity-50 transition-all active:scale-[0.98]"
          >
            {saving
              ? "Saving..."
              : mode === "add"
                ? "Create Product"
                : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// Delete Confirmation Modal
// ============================================================

function DeleteConfirmModal({
  item,
  onConfirm,
  onClose,
  deleting,
}: {
  item: MenuItem;
  onConfirm: () => void;
  onClose: () => void;
  deleting: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-6">
      <div className="absolute inset-0 bg-black/50 animate-fade-in" onClick={onClose} />
      <div className="relative w-full max-w-[360px] bg-cafe-card rounded-2xl p-6 animate-scale-in text-center">
        <div className="w-14 h-14 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4">
          <AlertTriangle size={28} className="text-red-400" />
        </div>
        <h3 className="text-lg font-extrabold text-cafe-text mb-1">
          Delete Product
        </h3>
        <p className="text-sm text-cafe-muted mb-5">
          Are you sure you want to delete{" "}
          <span className="font-bold text-cafe-text">{item.name}</span>? This
          action cannot be undone.
        </p>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-btn text-sm font-bold text-cafe-muted bg-secondary hover:bg-secondary-dark transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={deleting}
            className="flex-1 py-3 rounded-btn text-sm font-bold text-white bg-red-500 hover:bg-red-600 disabled:opacity-50 transition-all active:scale-[0.98]"
          >
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
