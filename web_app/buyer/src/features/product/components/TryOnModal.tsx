import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { X, Upload } from "lucide-react";
import { Button } from "../../../shared/ui/Button";
import { tryOnApi } from "../api/tryOnApi";
import "./TryOnModal.css";

interface TryOnModalProps {
  open: boolean;
  onClose: () => void;
  productName: string;
  productImageUrl: string;
  tryOnType: string;
}

export const TryOnModal = ({ open, onClose, productName, productImageUrl, tryOnType }: TryOnModalProps) => {
  const [userImage, setUserImage] = useState<File | null>(null);
  const [userImagePreview, setUserImagePreview] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(
    () => Boolean(userImage && productImageUrl && tryOnType && !loading),
    [userImage, productImageUrl, tryOnType, loading]
  );

  useEffect(() => {
    return () => {
      if (userImagePreview) {
        URL.revokeObjectURL(userImagePreview);
      }
      if (resultUrl) {
        URL.revokeObjectURL(resultUrl);
      }
    };
  }, [resultUrl, userImagePreview]);

  useEffect(() => {
    if (!open) {
      setLoading(false);
      setError(null);
      setResultUrl((current) => {
        if (current) {
          URL.revokeObjectURL(current);
        }
        return null;
      });
    }
  }, [open]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;

    if (userImagePreview) {
      URL.revokeObjectURL(userImagePreview);
    }

    setUserImage(file);
    setError(null);
    setResultUrl((current) => {
      if (current) {
        URL.revokeObjectURL(current);
      }
      return null;
    });

    if (!file) {
      setUserImagePreview(null);
      return;
    }

    setUserImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async () => {
    if (!userImage || !productImageUrl || !tryOnType) {
      setError("Vui lòng chọn ảnh cá nhân trước khi thử đồ.");
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const productImage = await fetchProductImageFile(productImageUrl, productName);
      const previewUrl = await tryOnApi.createTryOnPreview({
        userImage,
        productImage,
        tryOnType,
      });
      setResultUrl(previewUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tạo ảnh thử đồ.");
    } finally {
      setLoading(false);
    }
  };

  const fetchProductImageFile = async (imageUrl: string, fallbackName: string) => {
    const response = await fetch(imageUrl);
    if (!response.ok) {
      throw new Error("Không thể tải ảnh sản phẩm để thử đồ.");
    }

    const blob = await response.blob();
    const fileName = buildFileName(imageUrl, fallbackName, blob.type);
    return new File([blob], fileName, { type: blob.type || "image/jpeg" });
  };

  const buildFileName = (imageUrl: string, fallbackName: string, mimeType: string) => {
    const urlPath = imageUrl.split("?")[0].split("#")[0];
    const lastSegment = urlPath.substring(urlPath.lastIndexOf("/") + 1);
    if (lastSegment && lastSegment.includes(".")) {
      return lastSegment;
    }

    const extension =
      mimeType === "image/png" ? ".png" : mimeType === "image/webp" ? ".webp" : ".jpg";

    const safeBaseName = fallbackName.trim().replace(/\s+/g, "-").toLowerCase() || "product-image";
    return `${safeBaseName}${extension}`;
  };

  if (!open) {
    return null;
  }

  return (
    <div className="try-on-modal__backdrop" onClick={onClose}>
      <div className="try-on-modal__panel" onClick={(event) => event.stopPropagation()}>
        <div className="try-on-modal__header">
          <div>
            <div className="try-on-modal__eyebrow">AI Virtual Try-On</div>
            <h3 className="try-on-modal__title">{productName}</h3>
          </div>
          <button className="try-on-modal__close" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        <div className="try-on-modal__body">
          <div className="try-on-modal__upload">
            <label className="try-on-modal__upload-box" htmlFor="try-on-user-image">
              {userImagePreview ? (
                <img className="try-on-modal__preview" src={userImagePreview} alt="Ảnh của bạn" />
              ) : (
                <>
                  <Upload size={22} />
                  <span>Chọn ảnh selfie hoặc ảnh toàn thân</span>
                  <small>Hỗ trợ ảnh rõ người, đứng thẳng, đủ sáng.</small>
                </>
              )}
            </label>
            <input
              id="try-on-user-image"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="try-on-modal__file-input"
            />
          </div>

          <div className="try-on-modal__summary">
            <div className="try-on-modal__summary-label">Loại thử đồ</div>
            <div className="try-on-modal__summary-value">{tryOnType || "Chưa hỗ trợ"}</div>
            <div className="try-on-modal__product-image">
              <img src={productImageUrl} alt={productName} />
            </div>
          </div>
        </div>

        <div className="try-on-modal__actions">
          <Button onClick={onClose}>Đóng</Button>
          <Button onClick={handleSubmit} disabled={!canSubmit} style={{ backgroundColor: "#111827", color: "#fff" }}>
            {loading ? "Đang xử lý..." : "Thử đồ ngay"}
          </Button>
        </div>

        {error ? <div className="try-on-modal__error">{error}</div> : null}

        <div className="try-on-modal__result">
          <div className="try-on-modal__result-label">Kết quả</div>
          {loading ? (
            <div className="try-on-modal__loading">AI đang xử lý ảnh...</div>
          ) : resultUrl ? (
            <img className="try-on-modal__result-image" src={resultUrl} alt="Kết quả thử đồ" />
          ) : (
            <div className="try-on-modal__empty">Kết quả sẽ hiển thị ở đây sau khi xử lý.</div>
          )}
        </div>
      </div>
    </div>
  );
};
