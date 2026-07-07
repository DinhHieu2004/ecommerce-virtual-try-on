import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import { Camera, Clock, RefreshCw, X, Upload } from "lucide-react";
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
  const { t } = useTranslation();
  const [userImage, setUserImage] = useState<File | null>(null);
  const [userImagePreview, setUserImagePreview] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [captureDelay, setCaptureDelay] = useState(10);
  const [captureCountdown, setCaptureCountdown] = useState<number | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const countdownTimeoutRef = useRef<number | null>(null);

  const canSubmit = useMemo(
    () => Boolean(userImage && productImageUrl && tryOnType && !loading),
    [userImage, productImageUrl, tryOnType, loading],
  );

  const stopCaptureTimer = useCallback(() => {
    if (countdownTimeoutRef.current !== null) {
      window.clearTimeout(countdownTimeoutRef.current);
      countdownTimeoutRef.current = null;
    }
    setCaptureCountdown(null);
  }, []);

  const stopCamera = useCallback(() => {
    stopCaptureTimer();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setCameraStarting(false);
  }, [stopCaptureTimer]);

  const setSelectedUserImage = useCallback((file: File | null) => {
    setUserImage(file);
    setError(null);
    setResultUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
    setUserImagePreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return file ? URL.createObjectURL(file) : null;
    });
  }, []);

  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play();
    }
  }, [cameraActive]);

  useEffect(() => {
    if (!cameraActive || captureCountdown === null) return;

    if (captureCountdown <= 0) {
      void handleCapturePhoto();
      return;
    }

    countdownTimeoutRef.current = window.setTimeout(() => {
      setCaptureCountdown((current) => (current === null ? null : current - 1));
    }, 1000);

    return () => {
      if (countdownTimeoutRef.current !== null) {
        window.clearTimeout(countdownTimeoutRef.current);
        countdownTimeoutRef.current = null;
      }
    };
  }, [cameraActive, captureCountdown]);

  useEffect(() => {
    return () => {
      stopCamera();
      setUserImagePreview((current) => {
        if (current) URL.revokeObjectURL(current);
        return null;
      });
      setResultUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return null;
      });
    };
  }, [stopCamera]);

  useEffect(() => {
    if (!open) {
      stopCamera();
      setLoading(false);
      setError(null);
      setResultUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return null;
      });
    }
  }, [open, stopCamera]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    stopCamera();
    setSelectedUserImage(file);
    event.target.value = "";
  };

  const handleStartCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(t("tryOn.cameraUnsupported"));
      return;
    }

    try {
      stopCamera();
      setCameraStarting(true);
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 1600 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
    } catch {
      setError(t("tryOn.cameraError"));
    } finally {
      setCameraStarting(false);
    }
  };

  const handleStartCaptureTimer = () => {
    if (!cameraActive) return;
    setError(null);
    setCaptureCountdown(captureDelay);
  };

  const handleCapturePhoto = async () => {
    stopCaptureTimer();
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.videoWidth === 0 || video.videoHeight === 0) {
      setError(t("tryOn.cameraCaptureError"));
      return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      setError(t("tryOn.cameraCaptureError"));
      return;
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
    if (!blob) {
      setError(t("tryOn.cameraCaptureError"));
      return;
    }

    const file = new File([blob], `try-on-camera-${Date.now()}.jpg`, { type: "image/jpeg" });
    stopCamera();
    setSelectedUserImage(file);
  };

  const handleSubmit = async () => {
    if (!userImage || !productImageUrl || !tryOnType) {
      setError(t("tryOn.missingInput"));
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const productImage = await fetchProductImageFile(productImageUrl, productName, t("tryOn.productImageError"));
      const previewUrl = await tryOnApi.createTryOnPreview({ userImage, productImage, tryOnType });
      setResultUrl(previewUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("tryOn.createError"));
    } finally {
      setLoading(false);
    }
  };

  const fetchProductImageFile = async (imageUrl: string, fallbackName: string, errorMessage: string) => {
    const response = await fetch(imageUrl);
    if (!response.ok) throw new Error(errorMessage);
    const blob = await response.blob();
    const fileName = buildFileName(imageUrl, fallbackName, blob.type);
    return new File([blob], fileName, { type: blob.type || "image/jpeg" });
  };

  const buildFileName = (imageUrl: string, fallbackName: string, mimeType: string) => {
    const urlPath = imageUrl.split("?")[0].split("#")[0];
    const lastSegment = urlPath.substring(urlPath.lastIndexOf("/") + 1);
    if (lastSegment && lastSegment.includes(".")) return lastSegment;
    const extension = mimeType === "image/png" ? ".png" : mimeType === "image/webp" ? ".webp" : ".jpg";
    const safeBaseName = fallbackName.trim().replace(/\s+/g, "-").toLowerCase() || "product-image";
    return `${safeBaseName}${extension}`;
  };

  if (!open) return null;

  return (
    <div className="try-on-modal__backdrop" onClick={onClose}>
      <div className="try-on-modal__panel" onClick={(event) => event.stopPropagation()}>
        <div className="try-on-modal__header">
          <div>
            <div className="try-on-modal__eyebrow">{t("tryOn.eyebrow")}</div>
            <h3 className="try-on-modal__title">{productName}</h3>
          </div>
          <button className="try-on-modal__close" onClick={onClose} aria-label={t("common.close")}>
            <X size={18} />
          </button>
        </div>

        <div className="try-on-modal__body">
          <div className="try-on-modal__upload">
            {cameraActive ? (
              <div className="try-on-modal__camera-box">
                <video ref={videoRef} className="try-on-modal__camera-video" autoPlay playsInline muted />
              </div>
            ) : (
              <label className="try-on-modal__upload-box" htmlFor="try-on-user-image">
                {userImagePreview ? (
                  <img className="try-on-modal__preview" src={userImagePreview} alt={t("tryOn.userImageAlt")} />
                ) : (
                  <>
                    <Upload size={22} />
                    <span>{t("tryOn.uploadTitle")}</span>
                    <small>{t("tryOn.uploadHint")}</small>
                  </>
                )}
              </label>
            )}
            <input id="try-on-user-image" type="file" accept="image/*" onChange={handleFileChange} className="try-on-modal__file-input" />
            <canvas ref={canvasRef} className="try-on-modal__capture-canvas" aria-hidden="true" />
            <div className="try-on-modal__capture-actions">
              {cameraActive ? (
                <>
                  <div className="try-on-modal__timer-controls" aria-label={t("tryOn.timerLabel")}>
                    {[10, 15, 20].map((seconds) => (
                      <button
                        key={seconds}
                        type="button"
                        className={`try-on-modal__timer-option${captureDelay === seconds ? " try-on-modal__timer-option--active" : ""}`}
                        onClick={() => setCaptureDelay(seconds)}
                        disabled={captureCountdown !== null}
                      >
                        {t("tryOn.timerSeconds", { seconds })}
                      </button>
                    ))}
                  </div>
                  <button type="button" className="try-on-modal__tool-button" onClick={handleCapturePhoto}>
                    <Camera size={16} />
                    <span>{t("tryOn.capturePhoto")}</span>
                  </button>
                  {captureCountdown === null ? (
                    <button type="button" className="try-on-modal__tool-button" onClick={handleStartCaptureTimer}>
                      <Clock size={16} />
                      <span>{t("tryOn.startTimer")}</span>
                    </button>
                  ) : (
                    <button type="button" className="try-on-modal__tool-button try-on-modal__tool-button--secondary" onClick={stopCaptureTimer}>
                      <X size={16} />
                      <span>{t("tryOn.cancelTimer")}</span>
                    </button>
                  )}
                  <button type="button" className="try-on-modal__tool-button try-on-modal__tool-button--secondary" onClick={stopCamera}>
                    <X size={16} />
                    <span>{t("common.cancel")}</span>
                  </button>
                </>
              ) : (
                <button type="button" className="try-on-modal__tool-button" onClick={handleStartCamera} disabled={cameraStarting || loading}>
                  {userImagePreview ? <RefreshCw size={16} /> : <Camera size={16} />}
                  <span>{cameraStarting ? t("tryOn.cameraStarting") : userImagePreview ? t("tryOn.retakePhoto") : t("tryOn.openCamera")}</span>
                </button>
              )}
            </div>
            {captureCountdown !== null ? (
              <div className="try-on-modal__countdown" aria-live="polite">
                {t("tryOn.countdownStatus", { seconds: captureCountdown })}
              </div>
            ) : null}
          </div>

          <div className="try-on-modal__summary">
            <div className="try-on-modal__summary-label">{t("tryOn.type")}</div>
            <div className="try-on-modal__summary-value">{tryOnType || t("tryOn.unsupported")}</div>
            <div className="try-on-modal__product-image">
              <img src={productImageUrl} alt={productName} />
            </div>
          </div>
        </div>

        <div className="try-on-modal__actions">
          <Button onClick={onClose}>{t("common.close")}</Button>
          <Button onClick={handleSubmit} disabled={!canSubmit} style={{ backgroundColor: "var(--primary)", color: "#fff" }}>
            {loading ? t("auth.processing") : t("tryOn.action")}
          </Button>
        </div>

        {error ? <div className="try-on-modal__error">{error}</div> : null}

        <div className="try-on-modal__result">
          <div className="try-on-modal__result-label">{t("tryOn.result")}</div>
          {loading ? (
            <div className="try-on-modal__loading">{t("tryOn.processing")}</div>
          ) : resultUrl ? (
            <img className="try-on-modal__result-image" src={resultUrl} alt={t("tryOn.result")} />
          ) : (
            <div className="try-on-modal__empty">{t("tryOn.empty")}</div>
          )}
        </div>
      </div>
    </div>
  );
};
