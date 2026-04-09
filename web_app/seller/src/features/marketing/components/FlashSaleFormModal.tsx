import { useEffect, useMemo, useState } from "react";
import { createFlashSale, getFlashSale, updateFlashSale } from "../api/promotions";
import { ProductPicker } from "./ProductPicker";
import type { ProductVariantOption, PromotionUpsertPayload } from "../types/promotion";

type Props = {
  shopId: string;
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
  editingId?: string | null;
};

export const FlashSaleFormModal = ({ shopId, open, onClose, onSaved, editingId }: Props) => {
  const [variantIds, setVariantIds] = useState<string[]>([]);
  const [selectedItems, setSelectedItems] = useState<ProductVariantOption[]>([]);
  const [flashPrice, setFlashPrice] = useState<number | "">("");
  const [stockLimit, setStockLimit] = useState<number | "">("");
  const [perUserLimit, setPerUserLimit] = useState<number | "">("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadFlashSale = async () => {
      if (!editingId) {
        setVariantIds([]);
        setSelectedItems([]);
        setFlashPrice("");
        setStockLimit("");
        setPerUserLimit("");
        setStartTime("");
        setEndTime("");
        setError(null);
        return;
      }

      try {
        const flashSale = await getFlashSale(editingId);
        if (!active) {
          return;
        }

        setVariantIds([flashSale.variantId]);
        setFlashPrice(flashSale.flashPrice);
        setStockLimit(flashSale.stockLimit);
        setPerUserLimit(flashSale.perUserLimit ?? "");
        setStartTime(flashSale.startTime.slice(0, 16));
        setEndTime(flashSale.endTime.slice(0, 16));
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Khong the tai flash sale.");
        }
      }
    };

    if (open) {
      void loadFlashSale();
    }

    return () => {
      active = false;
    };
  }, [editingId, open]);

  const selectedItem = selectedItems[0];
  const originalPrice = selectedItem?.originalPrice ?? 0;

  const discountValue = useMemo(() => {
    if (!selectedItem || flashPrice === "" || Number(flashPrice) <= 0) {
      return 0;
    }

    return Math.max(Number(selectedItem.originalPrice) - Number(flashPrice), 0);
  }, [flashPrice, selectedItem]);

  const validate = () => {
    if (!selectedItem) return "Vui long chon mot bien the san pham.";
    if (flashPrice === "" || Number(flashPrice) <= 0) return "Gia flash phai lon hon 0.";
    if (Number(flashPrice) >= selectedItem.originalPrice) return "Gia flash phai nho hon gia goc.";
    if (stockLimit === "" || Number(stockLimit) <= 0) return "So luong khuyen mai phai lon hon 0.";
    if (perUserLimit !== "" && Number(perUserLimit) > Number(stockLimit)) {
      return "Gioi han moi nguoi khong duoc lon hon tong so luong khuyen mai.";
    }
    if (!startTime || !endTime) return "Vui long chon thoi gian bat dau va ket thuc.";
    if (new Date(startTime) >= new Date(endTime)) return "Thoi gian bat dau phai som hon thoi gian ket thuc.";
    return null;
  };

  const handleSubmit = async () => {
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    const payload: PromotionUpsertPayload = {
      type: "FLASH_SALE",
      name: selectedItem!.productName,
      description: `Flash sale cho ${selectedItem!.productName} / ${selectedItem!.variantName}`,
      discountType: "FIXED_AMOUNT",
      discountValue,
      startTime: new Date(startTime).toISOString(),
      endTime: new Date(endTime).toISOString(),
      perUserLimit: perUserLimit === "" ? undefined : Number(perUserLimit),
      items: [
        {
          productId: selectedItem!.productId,
          variantId: selectedItem!.variantId,
          originalPrice: selectedItem!.originalPrice,
          stockLimit: Number(stockLimit),
        },
      ],
    };

    setSaving(true);
    setError(null);

    try {
      if (editingId) {
        await updateFlashSale(editingId, payload);
      } else {
        await createFlashSale(payload);
      }
      onSaved?.();
      onClose();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Luu flash sale that bai.");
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
            <p className="marketing-kicker">Flash sale</p>
            <h3>{editingId ? "Cap nhat flash sale" : "Tao flash sale moi"}</h3>
          </div>
          <button className="icon-button" onClick={onClose} type="button">
            x
          </button>
        </div>

        {error ? <div className="form-alert">{error}</div> : null}

        <div className="marketing-form-grid">
          <div className="form-field form-field-full">
            <span>Bien the tham gia flash sale</span>
            <ProductPicker
              multiple={false}
              onChange={setVariantIds}
              onItemsChange={setSelectedItems}
              shopId={shopId}
              value={variantIds}
            />
          </div>

          <label className="form-field">
            <span>Gia goc</span>
            <input readOnly value={originalPrice || ""} />
          </label>

          <label className="form-field">
            <span>Gia flash</span>
            <input
              min={0}
              onChange={(event) => setFlashPrice(event.target.value ? Number(event.target.value) : "")}
              type="number"
              value={flashPrice}
            />
          </label>

          <label className="form-field">
            <span>So luong khuyen mai</span>
            <input
              min={1}
              onChange={(event) => setStockLimit(event.target.value ? Number(event.target.value) : "")}
              type="number"
              value={stockLimit}
            />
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

          <label className="form-field">
            <span>Bat dau</span>
            <input onChange={(event) => setStartTime(event.target.value)} type="datetime-local" value={startTime} />
          </label>

          <label className="form-field">
            <span>Ket thuc</span>
            <input onChange={(event) => setEndTime(event.target.value)} type="datetime-local" value={endTime} />
          </label>
        </div>

        <div className="marketing-modal-actions">
          <button className="btn-secondary" onClick={onClose} type="button">
            Huy
          </button>
          <button className="btn-primary" disabled={saving} onClick={() => void handleSubmit()} type="button">
            {saving ? "Dang luu..." : "Luu flash sale"}
          </button>
        </div>
      </div>
    </div>
  );
};
