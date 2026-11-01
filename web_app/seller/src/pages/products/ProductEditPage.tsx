import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import {
  getBrands,
  getProductById,
  getProductCategories,
  getShippingProviders,
  updateProduct,
} from "../../features/products/api";
import type {
  BrandOption,
  CategoryOption,
  ProductAttributeForm,
  ProductClassificationForm,
  ProductDetailResponse,
  ShippingProviderOption,
} from "../../features/products/types";
import "./CreateProductPage.css";
import "./ProductEditPage.css";

type EditVariantForm = {
  key: string;
  sku: string;
  price: string;
  stockQuantity: string;
  variantImage: string;
};

type ProductImageItem = {
  id: string;
  file: File;
  previewUrl: string;
};

type FormState = {
  productName: string;
  description: string;
  categoryId: string;
  brandId: string;
  gtin: string;
  originCountry: string;
  warrantyType: string;
  warrantyPeriod: string;
  manufacturingDate: string;
  isPreorder: boolean;
  preorderDays: string;
  shippingProviderIds: string[];
  packageLength: string;
  packageWidth: string;
  packageHeight: string;
  packageWeight: string;
};

type ValidationIssue = {
  section: string;
  message: string;
};

const EMPTY_FORM: FormState = {
  productName: "",
  description: "",
  categoryId: "",
  brandId: "",
  gtin: "",
  originCountry: "",
  warrantyType: "",
  warrantyPeriod: "",
  manufacturingDate: "",
  isPreorder: false,
  preorderDays: "",
  shippingProviderIds: [],
  packageLength: "",
  packageWidth: "",
  packageHeight: "",
  packageWeight: "",
};

const EMPTY_ATTRIBUTE = (): ProductAttributeForm => ({
  id: createId(),
  attributeName: "",
  attributeValue: "",
});

const EMPTY_CLASSIFICATION = (): ProductClassificationForm => ({
  id: createId(),
  classificationName: "",
  classificationLevel: "_1",
  options: [EMPTY_OPTION()],
});

const EMPTY_OPTION = () => ({
  id: createId(),
  optionName: "",
  optionImage: "",
  displayOrder: "1",
});

const DEFAULT_SKU_PREFIX = "PL";

export function ProductEditPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { productId } = useParams();

  const [product, setProduct] = useState<ProductDetailResponse | null>(null);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [brands, setBrands] = useState<BrandOption[]>([]);
  const [shippingProviders, setShippingProviders] = useState<ShippingProviderOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingShippingProviders, setLoadingShippingProviders] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shippingProviderError, setShippingProviderError] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [attributes, setAttributes] = useState<ProductAttributeForm[]>([EMPTY_ATTRIBUTE()]);
  const [classifications, setClassifications] = useState<ProductClassificationForm[]>([
    EMPTY_CLASSIFICATION(),
  ]);
  const [skuPrefix, setSkuPrefix] = useState(DEFAULT_SKU_PREFIX);
  const [variantState, setVariantState] = useState<Record<string, EditVariantForm>>({});
  const [variantImageFiles, setVariantImageFiles] = useState<Record<string, File | null>>({});
  const [variantImagePreviews, setVariantImagePreviews] = useState<Record<string, string | null>>(
    {},
  );
  const [productImages, setProductImages] = useState<ProductImageItem[]>([]);

  useEffect(() => {
    if (!productId) {
      setLoading(false);
      setError(i18n.t("productDetail.missingId"));
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);
    setShippingProviderError(null);
    setLoadingShippingProviders(true);

    Promise.all([
      getProductById(productId),
      getProductCategories(),
      getBrands(),
      getShippingProviders(),
    ])
      .then(([detail, categoryResponse, brandResponse, shippingProviderResponse]) => {
        if (!active) {
          return;
        }

        setProduct(detail);
        setCategories(flattenCategories(categoryResponse));
        setBrands(brandResponse);
        setShippingProviders(shippingProviderResponse);
        setForm(mapDetailToForm(detail));
        setAttributes(mapAttributes(detail.attributes));
        setClassifications(mapClassifications(detail.classifications));
        setSkuPrefix(deriveSkuPrefix(detail.variants));
        setVariantState(buildVariantStateFromDetail(detail));
        setVariantImageFiles({});
        setVariantImagePreviews({});
        setProductImages([]);
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : i18n.t("productDetail.loadError"));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setLoadingShippingProviders(false);
        }
      });

    return () => {
      active = false;
    };
  }, [i18n, productId]);

  const generatedVariants = useMemo(
    () => buildVariantCombinations(classifications, skuPrefix),
    [classifications, skuPrefix],
  );

  const variantColumns = useMemo(
    () =>
      classifications
        .filter((classification) => classification.classificationName.trim())
        .map((classification) => classification.classificationName.trim()),
    [classifications],
  );

  useEffect(() => {
    setVariantState((current) => {
      const next: Record<string, EditVariantForm> = {};

      for (const combo of generatedVariants) {
        next[combo.key] =
          current[combo.key] ?? {
            key: combo.key,
            sku: combo.suggestedSku,
            price: "",
            stockQuantity: "",
            variantImage: "",
          };
      }

      return next;
    });
  }, [generatedVariants]);

  const detailPreview = useMemo(
    () => ({
      attributes: product?.attributes ?? [],
      classifications: product?.classifications ?? [],
      images: product?.images ?? [],
      variants: product?.variants ?? [],
      shippingProviders: product?.shippingProviders ?? [],
    }),
    [product],
  );

  const validation = useMemo(() => {
    const issues: ValidationIssue[] = [];

    if (!form.productName.trim()) {
      issues.push({ section: "info", message: t("productForm.validation.name") });
    }

    if (!form.categoryId.trim()) {
      issues.push({ section: "info", message: t("productForm.validation.category") });
    }

    const attributeIssues = attributes.some(
      (item) => item.attributeName.trim() && !item.attributeValue.trim(),
    );
    if (attributeIssues) {
      issues.push({ section: "attributes", message: t("productForm.validation.attribute") });
    }

    if (form.isPreorder && !form.preorderDays.trim()) {
      issues.push({ section: "info", message: t("productForm.validation.preorderDays") });
    }

    const invalidClassification = classifications.some((classification) => {
      const hasName = classification.classificationName.trim();
      const hasOptions = classification.options.some((option) => option.optionName.trim());
      return hasName && !hasOptions;
    });
    if (invalidClassification) {
      issues.push({ section: "classifications", message: t("productForm.validation.classification") });
    }

    const missingVariantFields = generatedVariants.length > 0
      && generatedVariants.some((combo) => {
        const variant = variantState[combo.key];
        if (!variant) {
          return true;
        }

        return !variant.sku.trim() || !variant.price.trim() || !variant.stockQuantity.trim();
      });
    if (missingVariantFields) {
      issues.push({ section: "variants", message: t("productForm.validation.variant") });
    }

    const shippingValues = [
      form.packageLength,
      form.packageWidth,
      form.packageHeight,
      form.packageWeight,
    ];
    const shippingHasAny = shippingValues.some((value) => value.trim().length > 0);
    const shippingHasAll = shippingValues.every((value) => value.trim().length > 0);
    if (shippingHasAny && !shippingHasAll) {
      issues.push({ section: "shipping", message: t("productForm.validation.shipping") });
    }

    return issues;
  }, [
    attributes,
    classifications,
    form.categoryId,
    form.isPreorder,
    form.packageHeight,
    form.packageLength,
    form.packageWeight,
    form.packageWidth,
    form.preorderDays,
    form.productName,
    generatedVariants,
    t,
    variantState,
  ]);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function addAttribute() {
    setAttributes((current) => [...current, EMPTY_ATTRIBUTE()]);
  }

  function updateAttribute(id: string, patch: Partial<ProductAttributeForm>) {
    setAttributes((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function removeAttribute(id: string) {
    setAttributes((current) =>
      current.length === 1 ? [EMPTY_ATTRIBUTE()] : current.filter((item) => item.id !== id),
    );
  }

  function addClassification() {
    setClassifications((current) => [...current, EMPTY_CLASSIFICATION()]);
  }

  function updateClassification(id: string, patch: Partial<ProductClassificationForm>) {
    setClassifications((current) =>
      current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }

  function removeClassification(id: string) {
    setClassifications((current) =>
      current.length === 1
        ? [EMPTY_CLASSIFICATION()]
        : current.filter((item) => item.id !== id),
    );
  }

  function addOption(classificationId: string) {
    setClassifications((current) =>
      current.map((item) => {
        if (item.id !== classificationId) {
          return item;
        }

        const displayOrder = String(item.options.length + 1);
        return {
          ...item,
          options: [...item.options, { ...EMPTY_OPTION(), displayOrder }],
        };
      }),
    );
  }

  function updateOption(
    classificationId: string,
    optionId: string,
    patch: Partial<ReturnType<typeof EMPTY_OPTION>>,
  ) {
    setClassifications((current) =>
      current.map((classification) => {
        if (classification.id !== classificationId) {
          return classification;
        }

        return {
          ...classification,
          options: classification.options.map((option) =>
            option.id === optionId ? { ...option, ...patch } : option,
          ),
        };
      }),
    );
  }

  function removeOption(classificationId: string, optionId: string) {
    setClassifications((current) =>
      current.map((classification) => {
        if (classification.id !== classificationId) {
          return classification;
        }

        const nextOptions =
          classification.options.length === 1
            ? [{ ...EMPTY_OPTION() }]
            : classification.options.filter((option) => option.id !== optionId);

        return {
          ...classification,
          options: nextOptions.map((option, index) => ({
            ...option,
            displayOrder: String(index + 1),
          })),
        };
      }),
    );
  }

  function updateVariant(key: string, patch: Partial<EditVariantForm>) {
    setVariantState((current) => ({
      ...current,
      [key]: {
        ...current[key],
        ...patch,
      },
    }));
  }

  function handleProductImageInput(files: FileList | null) {
    if (!files || files.length === 0) {
      return;
    }

    const nextItems = Array.from(files).map((file) => ({
      id: createId(),
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setProductImages((current) => [...current, ...nextItems]);
  }

  function removeProductImage(id: string) {
    setProductImages((current) => {
      const next = current.filter((item) => {
        if (item.id === id) {
          URL.revokeObjectURL(item.previewUrl);
          return false;
        }
        return true;
      });

      return next;
    });
  }

  function handleVariantImageChange(key: string, file: File | null) {
    setVariantImageFiles((current) => {
      const next = { ...current, [key]: file };
      return next;
    });

    setVariantImagePreviews((current) => {
      const previous = current[key];
      if (previous) {
        URL.revokeObjectURL(previous);
      }

      if (!file) {
        return { ...current, [key]: null };
      }

      return { ...current, [key]: URL.createObjectURL(file) };
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!productId || !product) {
      return;
    }

    if (validation.length > 0) {
      setError(validation[0].message);
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append(
        "product",
        JSON.stringify(
          buildPayload({
            form,
            product,
            attributes,
            classifications,
            generatedVariants,
            variantState,
          }),
        ),
      );

      productImages.forEach((item) => {
        formData.append("productImages", item.file);
      });

      generatedVariants.forEach((combo) => {
        const file = variantImageFiles[combo.key];
        const sku = variantState[combo.key]?.sku?.trim() || combo.suggestedSku;
        if (file && sku) {
          formData.append(`variantImages[${sku}]`, file);
        }
      });

      await updateProduct(
        productId,
        formData,
      );
      navigate(`/products/${productId}`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : t("productForm.updateError"));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="edit-state surface-card">{t("productDetail.loading")}</div>;
  }

  if (error || !product) {
    return <div className="edit-state error surface-card">{error || t("productDetail.empty")}</div>;
  }

  return (
    <div className="product-edit-page">
      <header className="edit-hero surface-card">
        <div>
          <p className="page-kicker">{t("productForm.editKicker")}</p>
          <h1>{t("productForm.editTitle")}</h1>
          <p className="page-description">{t("productForm.editDescription")}</p>
        </div>
        <div className="header-actions">
          <button type="button" className="secondary-action" onClick={() => navigate(`/products/${product.productId}`)}>
            {t("productForm.viewDetail")}
          </button>
          <button type="button" className="secondary-action" onClick={() => navigate("/products")}>
            {t("productForm.back")}
          </button>
        </div>
      </header>

      <div className="edit-grid">
        <form
          className="edit-form surface-card"
          onSubmit={(event) => void handleSubmit(event)}
        >
          <section className="form-panel">
            <div className="panel-heading">
              <div>
                <p className="panel-kicker">{t("productForm.sectionBasic")}</p>
                <h2>{t("productDetail.basicInfo")}</h2>
              </div>
              <span className="panel-badge">{product.productId}</span>
            </div>

            <div className="form-grid two-col">
              <label className="field">
                <span>{t("productForm.name")}</span>
                <input
                  className="form-control"
                  value={form.productName}
                  onChange={(event) => updateField("productName", event.target.value)}
                />
              </label>

              <label className="field">
                <span>{t("productForm.category")}</span>
                <select
                  className="form-control"
                  value={form.categoryId}
                  onChange={(event) => updateField("categoryId", event.target.value)}
                >
                  <option value="">{t("productForm.selectCategory")}</option>
                  {categories.map((category) => (
                    <option key={category.categoryId} value={category.categoryId}>
                      {category.categoryPath || category.categoryName}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>{t("productForm.brand")}</span>
                <select
                  className="form-control"
                  value={form.brandId}
                  onChange={(event) => updateField("brandId", event.target.value)}
                >
                  <option value="">{t("productForm.selectBrand")}</option>
                  {brands.map((brand) => (
                    <option key={brand.brandId} value={brand.brandId}>
                      {brand.brandName}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span>{t("productForm.gtin")}</span>
                <input
                  className="form-control"
                  value={form.gtin}
                  onChange={(event) => updateField("gtin", event.target.value)}
                />
              </label>

              <label className="field">
                <span>{t("productForm.origin")}</span>
                <input
                  className="form-control"
                  value={form.originCountry}
                  onChange={(event) => updateField("originCountry", event.target.value)}
                />
              </label>

              <label className="field">
                <span>{t("productForm.warrantyType")}</span>
                <input
                  className="form-control"
                  value={form.warrantyType}
                  onChange={(event) => updateField("warrantyType", event.target.value)}
                />
              </label>

              <label className="field">
                <span>{t("productForm.warrantyPeriod")}</span>
                <input
                  className="form-control"
                  value={form.warrantyPeriod}
                  onChange={(event) => updateField("warrantyPeriod", event.target.value)}
                />
              </label>

              <label className="field">
                <span>{t("productForm.manufactureDate")}</span>
                <input
                  className="form-control"
                  type="date"
                  value={form.manufacturingDate}
                  onChange={(event) => updateField("manufacturingDate", event.target.value)}
                />
              </label>

              <label className="field checkbox-field">
                <input
                  type="checkbox"
                  checked={form.isPreorder}
                  onChange={(event) => updateField("isPreorder", event.target.checked)}
                />
                <span>{t("productForm.preorder")}</span>
              </label>

              <label className="field">
                <span>{t("productForm.preorderDays")}</span>
                <input
                  className="form-control"
                  type="number"
                  min="0"
                  value={form.preorderDays}
                  onChange={(event) => updateField("preorderDays", event.target.value)}
                  disabled={!form.isPreorder}
                />
              </label>
            </div>

            <label className="field">
              <span>{t("productForm.description")}</span>
              <textarea
                className="form-control"
                rows={6}
                value={form.description}
                onChange={(event) => updateField("description", event.target.value)}
              />
            </label>
          </section>

          <section className="form-panel">
            <div className="panel-heading">
              <div>
                <p className="panel-kicker">{t("productForm.sectionImages")}</p>
                <h2>{t("productForm.galleryVariants")}</h2>
              </div>
              <span className="panel-badge">
                {t("productForm.imageCount", { count: detailPreview.images.length + productImages.length })}
              </span>
            </div>

            <div className="field">
              <span>{t("productForm.images")}</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(event) => handleProductImageInput(event.target.files)}
              />
              <span className="field-note">
                {t("productForm.replaceGalleryHint")}
              </span>
            </div>

            <div className="preview-stack">
              <section>
                <span className="preview-label">{t("productForm.currentGallery")}</span>
                <div className="image-grid">
                  {(detailPreview.images.length
                    ? detailPreview.images
                    : detailPreview.variants.map((variant) => ({ imageUrl: variant.variantImage })))
                    .filter((item) => Boolean(item.imageUrl))
                    .map((item, index) => (
                      <figure key={`${item.imageUrl}-${index}`} className="image-card">
                        <img src={item.imageUrl || ""} alt={product.productName || "product"} />
                      </figure>
                    ))}
                </div>
              </section>

              {productImages.length ? (
                <section>
                  <span className="preview-label">{t("productForm.pendingUploads")}</span>
                  <div className="image-grid">
                    {productImages.map((item) => (
                      <figure key={item.id} className="image-card">
                        <img src={item.previewUrl} alt={t("productForm.newUploadAlt")} />
                        <button
                          type="button"
                          className="chip-remove"
                          onClick={() => removeProductImage(item.id)}
                        >
                          {t("productForm.removeImage")}
                        </button>
                      </figure>
                    ))}
                  </div>
                </section>
              ) : null}
            </div>
          </section>

          <section className="form-panel">
            <div className="panel-heading">
              <div>
                <p className="panel-kicker">{t("productForm.sectionAttributes")}</p>
                <h2>{t("productForm.attributes")}</h2>
              </div>
              <button type="button" className="secondary-action" onClick={addAttribute}>
                {t("productForm.addAttribute")}
              </button>
            </div>

            <div className="stack">
              {attributes.map((attribute) => (
                <div key={attribute.id} className="repeat-row">
                  <label className="field">
                    <span>{t("productForm.attributeName")}</span>
                    <input
                      className="form-control"
                      value={attribute.attributeName}
                      onChange={(event) =>
                        updateAttribute(attribute.id, { attributeName: event.target.value })
                      }
                    />
                  </label>

                  <label className="field">
                    <span>{t("productForm.attributeValue")}</span>
                    <input
                      className="form-control"
                      value={attribute.attributeValue}
                      onChange={(event) =>
                        updateAttribute(attribute.id, { attributeValue: event.target.value })
                      }
                    />
                  </label>

                  <button
                    type="button"
                    className="danger-action"
                    onClick={() => removeAttribute(attribute.id)}
                  >
                    {t("productForm.remove")}
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="form-panel">
            <div className="panel-heading">
              <div>
                <p className="panel-kicker">{t("productForm.sectionClassifications")}</p>
                <h2>{t("productForm.classificationOptions")}</h2>
              </div>
              <button type="button" className="secondary-action" onClick={addClassification}>
                {t("productForm.addClassification")}
              </button>
            </div>

              <div className="field">
                <span>{t("productForm.skuPrefix")}</span>
                <input
                  className="form-control"
                  value={skuPrefix}
                onChange={(event) => setSkuPrefix(event.target.value.toUpperCase())}
                placeholder={DEFAULT_SKU_PREFIX}
              />
              <span className="field-note">
                {t("productForm.editSkuHint")}
              </span>
            </div>

            <div className="stack">
              {classifications.map((classification) => (
                <div key={classification.id} className="classification-card">
                  <div className="panel-heading">
                    <div>
                      <p className="panel-kicker">{t("productForm.classification")}</p>
                      <h3>{classification.classificationName || t("productForm.newClassification")}</h3>
                    </div>
                    <div className="header-actions">
                      <button
                        type="button"
                        className="secondary-action compact"
                        onClick={() => addOption(classification.id)}
                      >
                        {t("productForm.addOption")}
                      </button>
                      <button
                        type="button"
                        className="danger-action"
                        onClick={() => removeClassification(classification.id)}
                      >
                        {t("productForm.remove")}
                      </button>
                    </div>
                  </div>

                  <div className="form-grid classification-topline">
                    <label className="field">
                      <span>{t("productForm.classificationName")}</span>
                      <input
                        className="form-control"
                        value={classification.classificationName}
                        onChange={(event) =>
                          updateClassification(classification.id, {
                            classificationName: event.target.value,
                          })
                        }
                        placeholder={t("productForm.classificationPlaceholder")}
                      />
                    </label>

                    <button
                      type="button"
                      className="danger-action"
                      onClick={() => removeClassification(classification.id)}
                    >
                      {t("productForm.removeClassification")}
                    </button>
                  </div>

                  <div className="stack nested">
                    {classification.options.map((option) => (
                      <div key={option.id} className="option-card">
                        <div className="form-grid option-grid">
                          <label className="field">
                            <span>{t("productForm.optionName")}</span>
                            <input
                              className="form-control"
                              value={option.optionName}
                              onChange={(event) =>
                                updateOption(classification.id, option.id, {
                                  optionName: event.target.value,
                                })
                              }
                            />
                          </label>

                          <button
                            type="button"
                            className="danger-action"
                            onClick={() => removeOption(classification.id, option.id)}
                          >
                            {t("productForm.remove")}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    className="secondary-action compact"
                    onClick={() => addOption(classification.id)}
                  >
                    {t("productForm.addOption")}
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="form-panel">
            <div className="panel-heading">
              <div>
                <p className="panel-kicker">{t("productForm.sectionVariants")}</p>
                <h2>{t("productForm.variantDetails")}</h2>
              </div>
              <span className="panel-badge">
                {t("productForm.variantCount", { count: generatedVariants.length })}
              </span>
            </div>

            {generatedVariants.length === 0 ? (
              <p className="empty-hint">
                {t("productForm.emptyVariantsEdit")}
              </p>
            ) : (
              <div className="variant-table-wrap">
                <div className="variant-bulk-bar">
                  <div className="variant-bulk-field">
                    <span>{t("productForm.applyAll")}</span>
                    <input className="form-control" type="text" placeholder={t("productForm.bulkPlaceholder")} disabled />
                  </div>
                  <button type="button" className="primary-action" disabled>
                    {t("productForm.applyAllButton")}
                  </button>
                </div>

                <table className="variant-table">
                  <thead>
                    <tr>
                      {variantColumns.map((column) => (
                        <th key={column}>
                          {column}
                        </th>
                      ))}
                      <th>{t("productForm.price")}</th>
                      <th>{t("productForm.stock")}</th>
                      <th>{t("productForm.variantSku")}</th>
                      <th>{t("productForm.variantImage")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {generatedVariants.map((combo) => {
                      const variant = variantState[combo.key];
                      if (!variant) {
                        return null;
                      }

                      return (
                        <tr key={combo.key}>
                          {combo.options.map((option) => (
                            <td key={`${combo.key}-${option.classificationName}-${option.optionName}`} className="variant-option-cell">
                              <span className="variant-option-name">{option.optionName}</span>
                            </td>
                          ))}
                          <td className="variant-input-cell">
                            <input
                              className="form-control"
                              type="number"
                              min="0"
                              step="1"
                              value={variant.price}
                              onChange={(event) => updateVariant(combo.key, { price: event.target.value })}
                              placeholder="20000000"
                            />
                          </td>
                          <td className="variant-input-cell">
                            <input
                              className="form-control"
                              type="number"
                              min="0"
                              step="1"
                              value={variant.stockQuantity}
                              onChange={(event) =>
                                updateVariant(combo.key, { stockQuantity: event.target.value })
                              }
                              placeholder="50"
                            />
                          </td>
                          <td className="variant-input-cell">
                            <input
                              className="form-control"
                              value={variant.sku}
                              onChange={(event) =>
                                updateVariant(combo.key, { sku: event.target.value.toUpperCase() })
                              }
                              placeholder={combo.suggestedSku}
                            />
                          </td>
                          <td className="variant-image-cell">
                            <label className="variant-upload">
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(event) =>
                                  handleVariantImageChange(combo.key, event.target.files?.[0] ?? null)
                                }
                              />
                              {variantImagePreviews[combo.key] || variant.variantImage ? (
                                <img
                                  src={variantImagePreviews[combo.key] || variant.variantImage}
                                  alt={combo.label}
                                />
                              ) : (
                                <span className="variant-upload-placeholder">+</span>
                              )}
                            </label>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="form-panel">
            <div className="panel-heading">
              <div>
                <p className="panel-kicker">{t("productForm.sectionShipping")}</p>
                <h2>{t("productForm.shippingDetails")}</h2>
              </div>
              <span className="panel-badge">
                {t("productForm.providerCount", { count: detailPreview.shippingProviders.length })}
              </span>
            </div>

            <div className="field">
              <span>{t("productForm.shippingProvider")}</span>
              <div className="provider-picker">
                {loadingShippingProviders ? (
                  <p className="field-note">{t("productForm.loadingProviders")}</p>
                ) : (
                  shippingProviders.map((provider) => {
                    const selected = form.shippingProviderIds.includes(provider.providerId);
                    return (
                      <label key={provider.providerId} className={`provider-option ${selected ? "selected" : ""}`}>
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={(event) => {
                            updateField(
                              "shippingProviderIds",
                              event.target.checked
                                ? Array.from(new Set([...form.shippingProviderIds, provider.providerId]))
                                : form.shippingProviderIds.filter((id) => id !== provider.providerId),
                            );
                          }}
                        />
                        <span>
                          <strong>{provider.providerName}</strong>
                          <small>{provider.serviceType ?? t("productForm.unknownService")}</small>
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
              {shippingProviderError ? <span className="field-note error">{shippingProviderError}</span> : null}
            </div>

            <div className="form-grid two-col">
              <label className="field">
                <span>{t("productForm.length")}</span>
                <input
                  className="form-control"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.packageLength}
                  onChange={(event) => updateField("packageLength", event.target.value)}
                />
              </label>
              <label className="field">
                <span>{t("productForm.width")}</span>
                <input
                  className="form-control"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.packageWidth}
                  onChange={(event) => updateField("packageWidth", event.target.value)}
                />
              </label>
              <label className="field">
                <span>{t("productForm.height")}</span>
                <input
                  className="form-control"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.packageHeight}
                  onChange={(event) => updateField("packageHeight", event.target.value)}
                />
              </label>
              <label className="field">
                <span>{t("productForm.weight")}</span>
                <input
                  className="form-control"
                  type="number"
                  min="0"
                  step="1"
                  value={form.packageWeight}
                  onChange={(event) => updateField("packageWeight", event.target.value)}
                />
              </label>
            </div>
          </section>

          {error ? <div className="alert error">{error}</div> : validation.length > 0 ? (
            <div className="alert error">{validation[0].message}</div>
          ) : null}

          <div className="submit-bar">
            <button type="button" className="secondary-action" onClick={() => navigate(`/products/${product.productId}`)}>
              {t("common.cancel")}
            </button>
            <button type="submit" className="primary-action" disabled={saving}>
              {saving ? t("common.saving") : t("productForm.saveChanges")}
            </button>
          </div>
        </form>

        <aside className="edit-side">
          <div className="surface-card side-card">
            <p className="panel-kicker">{t("productForm.preview")}</p>
            <h2>{t("productForm.existingData")}</h2>
            <div className="preview-stack">
              <section>
                <span className="preview-label">{t("productForm.images")}</span>
                <div className="mini-gallery">
                  {(detailPreview.images.length
                    ? detailPreview.images
                    : detailPreview.variants.map((variant) => ({ imageUrl: variant.variantImage })))
                    .filter((item) => Boolean(item.imageUrl))
                    .slice(0, 4)
                    .map((item, index) => (
                      <img key={`${item.imageUrl}-${index}`} src={item.imageUrl || ""} alt={product.productName || "product"} />
                    ))}
                </div>
              </section>

              <section>
                <span className="preview-label">{t("productForm.attributes")}</span>
                <div className="pill-list">
                  {detailPreview.attributes.length ? (
                    detailPreview.attributes.map((attribute, index) => (
                      <span key={`${attribute.attributeName}-${index}`} className="pill">
                        {attribute.attributeName}: {attribute.attributeValue}
                      </span>
                    ))
                  ) : (
                    <p className="empty-hint">{t("productDetail.noAttributes")}</p>
                  )}
                </div>
              </section>

              <section>
                <span className="preview-label">{t("productForm.classifications")}</span>
                <div className="stack">
                  {detailPreview.classifications.length ? (
                    detailPreview.classifications.map((classification, index) => (
                      <div key={`${classification.classificationName}-${index}`} className="classification-view">
                        <strong>{classification.classificationName}</strong>
                        <div className="pill-list">
                          {classification.options?.map((option, optionIndex) => (
                            <span key={`${option.optionName}-${optionIndex}`} className="pill">
                              {option.optionName}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="empty-hint">{t("productDetail.noClassifications")}</p>
                  )}
                </div>
              </section>

              <section>
                <span className="preview-label">{t("productForm.variants")}</span>
                <div className="stack">
                  {detailPreview.variants.length ? (
                    detailPreview.variants.slice(0, 4).map((variant, index) => (
                      <div key={`${variant.sku}-${index}`} className="variant-mini">
                        <strong>{variant.sku || variant.variantId}</strong>
                        <span>{t("productForm.stockCount", { count: variant.stockQuantity ?? 0 })}</span>
                      </div>
                    ))
                  ) : (
                    <p className="empty-hint">{t("productDetail.noVariants")}</p>
                  )}
                </div>
              </section>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function mapDetailToForm(product: ProductDetailResponse): FormState {
  return {
    productName: product.productName ?? "",
    description: product.description ?? "",
    categoryId: product.category?.categoryId ?? "",
    brandId: product.brand?.brandId ?? "",
    gtin: product.gtin ?? "",
    originCountry: product.originCountry ?? "",
    warrantyType: product.warrantyType ?? "",
    warrantyPeriod: product.warrantyPeriod ?? "",
    manufacturingDate: product.manufacturingDate ? product.manufacturingDate.slice(0, 10) : "",
    isPreorder: Boolean(product.isPreorder),
    preorderDays: product.preorderDays ? String(product.preorderDays) : "",
    packageLength: toStringValue(product.shipping?.packageLength),
    packageWidth: toStringValue(product.shipping?.packageWidth),
    packageHeight: toStringValue(product.shipping?.packageHeight),
    packageWeight: toStringValue(product.shipping?.packageWeight),
    shippingProviderIds: product.shippingProviders?.map((provider) => provider.providerId || "").filter(Boolean) ?? [],
  };
}

function mapAttributes(attributes?: ProductDetailResponse["attributes"]): ProductAttributeForm[] {
  if (!attributes?.length) {
    return [EMPTY_ATTRIBUTE()];
  }

  return attributes.map((attribute) => ({
    id: attribute.attributeId || createId(),
    attributeName: attribute.attributeName ?? "",
    attributeValue: attribute.attributeValue ?? "",
  }));
}

function mapClassifications(
  classifications?: ProductDetailResponse["classifications"],
): ProductClassificationForm[] {
  if (!classifications?.length) {
    return [EMPTY_CLASSIFICATION()];
  }

  return classifications.map((classification) => ({
    id: classification.classificationId || createId(),
    classificationName: classification.classificationName ?? "",
    classificationLevel: classification.classificationLevel ?? "_1",
    options:
      classification.options?.length
        ? classification.options.map((option) => ({
            id: option.optionId || createId(),
            optionName: option.optionName ?? "",
            optionImage: option.optionImage ?? "",
            displayOrder: String(option.displayOrder ?? 1),
          }))
        : [EMPTY_OPTION()],
  }));
}

function buildVariantStateFromDetail(product: ProductDetailResponse): Record<string, EditVariantForm> {
  const result: Record<string, EditVariantForm> = {};

  for (const variant of product.variants ?? []) {
    const key = buildVariantKeyFromDetail(variant);
    if (!key) {
      continue;
    }

    result[key] = {
      key,
      sku: variant.sku ?? "",
      price: toStringValue(variant.price),
      stockQuantity: toStringValue(variant.stockQuantity),
      variantImage: variant.variantImage ?? "",
    };
  }

  return result;
}

function buildPayload(params: {
  form: FormState;
  product: ProductDetailResponse;
  attributes: ProductAttributeForm[];
  classifications: ProductClassificationForm[];
  generatedVariants: Array<{
    key: string;
    label: string;
    options: Array<{
      classificationName: string;
      optionName: string;
    }>;
    suggestedSku: string;
  }>;
  variantState: Record<string, EditVariantForm>;
}) {
  const { form, product, attributes, classifications, generatedVariants, variantState } = params;

  return {
    shopId: product.shopId || "",
    categoryId: form.categoryId || null,
    brandId: form.brandId || null,
    productName: form.productName.trim(),
    description: form.description.trim() || null,
    gtin: form.gtin.trim() || null,
    originCountry: form.originCountry.trim() || null,
    warrantyType: form.warrantyType.trim() || null,
    warrantyPeriod: form.warrantyPeriod.trim() || null,
    manufacturingDate: form.manufacturingDate || null,
    isPreorder: form.isPreorder,
    preorderDays: form.isPreorder && form.preorderDays.trim() ? Number(form.preorderDays) : null,
    attributes: attributes
      .filter((item) => item.attributeName.trim() || item.attributeValue.trim())
      .map((item) => ({
        attributeName: item.attributeName.trim(),
        attributeValue: item.attributeValue.trim(),
      })),
    classifications: classifications
      .filter((classification) => classification.classificationName.trim())
      .map((classification) => ({
        classificationName: classification.classificationName.trim(),
        classificationLevel: "_1",
        options: classification.options
          .filter((option) => option.optionName.trim())
          .map((option) => ({
            optionName: option.optionName.trim(),
            optionImage: null,
            displayOrder: 1,
          })),
      })),
    variants: generatedVariants.map((combo) => {
      const variant = variantState[combo.key];
      return {
        sku: (variant?.sku ?? "").trim() || combo.suggestedSku,
        price: Number(variant?.price ?? 0),
        stockQuantity: Number(variant?.stockQuantity ?? 0),
        variantImage: (variant?.variantImage ?? "").trim() || null,
        options: combo.options,
      };
    }),
    shipping: hasAnyValue([
      form.packageLength,
      form.packageWidth,
      form.packageHeight,
      form.packageWeight,
    ])
      ? {
          packageLength: toNullableNumber(form.packageLength),
          packageWidth: toNullableNumber(form.packageWidth),
          packageHeight: toNullableNumber(form.packageHeight),
          packageWeight: toNullableInteger(form.packageWeight),
        }
      : null,
    shippingProviderIds: form.shippingProviderIds.filter((providerId) => providerId.trim().length > 0),
  };
}

function buildVariantCombinations(
  classifications: ProductClassificationForm[],
  skuPrefix: string,
): Array<{
  key: string;
  label: string;
  options: Array<{
    classificationName: string;
    optionName: string;
  }>;
  suggestedSku: string;
}> {
  const selectedClassifications = classifications
    .filter((classification) => classification.classificationName.trim())
    .map((classification) => ({
      classificationId: classification.id,
      classificationName: classification.classificationName.trim(),
      options: classification.options.filter((option) => option.optionName.trim()),
    }))
    .filter((classification) => classification.options.length > 0);

  if (selectedClassifications.length === 0) {
    return [];
  }

  return selectedClassifications.reduce<
    Array<{
      key: string;
      label: string;
      options: Array<{
        classificationName: string;
        optionName: string;
      }>;
      suggestedSku: string;
    }>
  >((accumulator, classification, classificationIndex) => {
    if (classificationIndex === 0) {
      return classification.options.map((option) => {
        const key = buildCombinationKey([{ optionId: option.id }]);
        const label = option.optionName.trim();
        return {
          key,
          label,
          suggestedSku: buildSku(skuPrefix, [option.optionName]),
          options: [
            {
              classificationName: classification.classificationName,
              optionName: option.optionName.trim(),
            },
          ],
        };
      });
    }

    const nextCombinations: Array<{
      key: string;
      label: string;
      options: Array<{
        classificationName: string;
        optionName: string;
      }>;
      suggestedSku: string;
    }> = [];

    for (const current of accumulator) {
      for (const option of classification.options) {
        const nextOptions = [
          ...current.options,
          {
            classificationName: classification.classificationName,
            optionName: option.optionName.trim(),
          },
        ];
        const key = buildCombinationKey(
          parseCombinationKey(current.key).concat({ optionId: option.id }),
        );

        nextCombinations.push({
          key,
          label: nextOptions.map((item) => item.optionName).join(" / "),
          suggestedSku: buildSku(skuPrefix, nextOptions.map((item) => item.optionName)),
          options: nextOptions,
        });
      }
    }

    return nextCombinations;
  }, []);
}

function buildVariantKeyFromDetail(variant: NonNullable<ProductDetailResponse["variants"]>[number]) {
  const items = (variant.options ?? [])
    .map((entry) => entry.option?.optionId)
    .filter((optionId): optionId is string => Boolean(optionId));

  if (items.length === 0) {
    return "";
  }

  return items
    .sort()
    .join("|");
}

function buildCombinationKey(
  items: Array<{ optionId: string }>,
): string {
  return items
    .map((item) => item.optionId)
    .sort()
    .join("|");
}

function parseCombinationKey(
  key: string,
): Array<{ optionId: string }> {
  if (!key) {
    return [];
  }

  return key.split("|").map((part) => {
    return {
      optionId: part,
    };
  });
}

function buildSku(prefix: string, optionNames: string[]): string {
  const cleanPrefix = normalizeSkuPart(prefix || DEFAULT_SKU_PREFIX);
  const parts = optionNames
    .map((value) => normalizeSkuPart(value))
    .filter((value) => value.length > 0);

  return [cleanPrefix, ...parts].filter(Boolean).join("-");
}

function deriveSkuPrefix(variants?: NonNullable<ProductDetailResponse["variants"]>) {
  const firstSku = variants?.find((variant) => variant.sku?.trim())?.sku?.trim();
  if (!firstSku) {
    return DEFAULT_SKU_PREFIX;
  }

  const [prefix] = firstSku.split("-");
  return prefix?.trim() || DEFAULT_SKU_PREFIX;
}

function normalizeSkuPart(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toUpperCase();
}

function createId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2, 10);
}

function flattenCategories(categories: CategoryOption[]): CategoryOption[] {
  const result: CategoryOption[] = [];

  function walk(category: CategoryOption) {
    result.push(category);
    category.children?.forEach(walk);
  }

  categories.forEach(walk);
  return result;
}

function hasAnyValue(values: Array<string | null | undefined>) {
  return values.some((value) => Boolean(value && String(value).trim()));
}

function toNullableNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function toNullableInteger(value: string): number | null {
  const parsed = toNullableNumber(value);
  return parsed === null ? null : Math.trunc(parsed);
}

function toStringValue(value?: number | string | null) {
  if (value == null) {
    return "";
  }
  return String(value);
}
