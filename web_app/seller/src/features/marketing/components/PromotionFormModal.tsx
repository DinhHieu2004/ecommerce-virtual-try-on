import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { createPromotion, getPromotion, updatePromotion } from "../api/promotions";
import { ProductPicker } from "./ProductPicker";
import type { DiscountType, ProductVariantOption, PromotionUpsertPayload } from "../types/promotion";

type Props = {
  shopId: string;
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
  editingId?: string | null;
};

export const PromotionFormModal = ({ shopId, open, onClose, onSaved, editingId }: Props) => {
  useTranslation();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<DiscountType>("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [perUserLimit, setPerUserLimit] = useState<number | "">("");
  const [variantIds, setVariantIds] = useState<string[]>([]);
  const [selectedItems, setSelectedItems] = useState<ProductVariantOption[]>([]);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadPromotion = async () => {
      if (!editingId) {
        setName("");
        setDescription("");
        setDiscountType("PERCENTAGE");
        setDiscountValue(0);
        setPerUserLimit("");
        setVariantIds([]);
        setSelectedItems([]);
        setStartTime("");
        setEndTime("");
        setError(null);
        return;
      }

      try {
        const promotion = await getPromotion(editingId);
        if (!active) {
          return;
        }

        setName(promotion.name);
        setDescription(promotion.description ?? "");
        setDiscountType(promotion.discountType);
        setDiscountValue(promotion.discountValue);
        setPerUserLimit(promotion.perUserLimit ?? "");
        setVariantIds(promotion.items.map((item) => item.variantId));
        setStartTime(promotion.startTime.slice(0, 16));
        setEndTime(promotion.endTime.slice(0, 16));
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Khong the tai khuyen mai.");
        }
      }
    };

    if (open) {
      void loadPromotion();
    }

    return () => {
      active = false;
    };
  }, [editingId, open]);

  const validate = () => {
    if (!name.trim()) return "Vui long nhap ten chuong trinh.";
    if (variantIds.length === 0) return "Vui long chon it nhat mot bien the san pham.";
    if (!startTime || !endTime) return "Vui long chon thoi gian bat dau va ket thuc.";
    if (new Date(startTime) >= new Date(endTime)) return "Thoi gian bat dau phai som hon thoi gian ket thuc.";
    if (discountType === "PERCENTAGE" && (discountValue <= 0 || discountValue > 100)) {
      return "Giam theo phan tram chi hop le trong khoang 1 den 100.";
    }
    if (discountType === "FIXED_AMOUNT" && discountValue <= 0) {
      return "So tien giam phai lon hon 0.";
    }
    return null;
  };

  const handleSubmit = async () => {
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    const payload: PromotionUpsertPayload = {
      type: "NORMAL",
      name: name.trim(),
      description: description.trim() || undefined,
      discountType,
      discountValue,
      startTime: new Date(startTime).toISOString(),
      endTime: new Date(endTime).toISOString(),
      perUserLimit: perUserLimit === "" ? undefined : Number(perUserLimit),
      items: selectedItems.map((item) => ({
        productId: item.productId,
        variantId: item.variantId,
        originalPrice: item.originalPrice,
      })),
    };

    setSaving(true);
    setError(null);

    try {
      if (editingId) {
        await updatePromotion(editingId, payload);
      } else {
        await createPromotion(payload);
      }
      onSaved?.();
      onClose();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Luu khuyen mai that bai.");
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return null;
  }

  return (
    <div className="marketing-modal-backdrop">
      <div className="marketing-modal">
        <div className="marketing-modal-header">
          <div>
            <p className="marketing-kicker">Shop discount</p>
            <h3>{editingId ? "Cap nhat chuong trinh" : "Tao chuong trinh moi"}</h3>
          </div>
          <button className="icon-button" onClick={onClose} type="button">
            x
          </button>
        </div>

        {error ? <div className="form-alert">{error}</div> : null}

        <div className="marketing-form-grid">
          <label className="form-field">
            <span>Ten chuong trinh</span>
            <input onChange={(event) => setName(event.target.value)} value={name} />
          </label>

          <label className="form-field">
            <span>Gioi han moi nguoi</span>
            <input
              min={1}
              onChange={(event) => setPerUserLimit(event.target.value ? Number(event.target.value) : "")}
              type="number"
              value={perUserLimit}
            />
          </label>

          <label className="form-field form-field-full">
            <span>Mo ta</span>
            <textarea onChange={(event) => setDescription(event.target.value)} rows={3} value={description} />
          </label>

          <label className="form-field">
            <span>Kieu giam gia</span>
            <select
              onChange={(event) => setDiscountType(event.target.value as DiscountType)}
              value={discountType}
            >
              <option value="PERCENTAGE">Giam theo %</option>
              <option value="FIXED_AMOUNT">Giam theo so tien</option>
            </select>
          </label>

          <label className="form-field">
            <span>Gia tri giam</span>
            <input
              min={0}
              onChange={(event) => setDiscountValue(Number(event.target.value) || 0)}
              type="number"
              value={discountValue}
            />
          </label>

          <label className="form-field">
            <span>Bat dau</span>
            <input onChange={(event) => setStartTime(event.target.value)} type="datetime-local" value={startTime} />
          </label>

          <label className="form-field">
            <span>Ket thuc</span>
            <input onChange={(event) => setEndTime(event.target.value)} type="datetime-local" value={endTime} />
          </label>

          <div className="form-field form-field-full">
            <span>Chon bien the san pham ap dung</span>
            <ProductPicker
              multiple
              onChange={setVariantIds}
              onItemsChange={setSelectedItems}
              shopId={shopId}
              value={variantIds}
            />
          </div>
        </div>

        <div className="marketing-modal-actions">
          <button className="btn-secondary" onClick={onClose} type="button">
            Huy
          </button>
          <button className="btn-primary" disabled={saving} onClick={() => void handleSubmit()} type="button">
            {saving ? "Dang luu..." : "Luu chuong trinh"}
          </button>
        </div>
      </div>
    </div>
  );
};
