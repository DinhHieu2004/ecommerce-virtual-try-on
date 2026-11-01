import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useSellerPortal } from "../../context/SellerPortalContext";
import {
  createProduct,
  getBrands,
  getProductCategories,
  getShippingProviders,
} from "../../features/products/api";
import type {
  BrandOption,
  CategoryOption,
  CreateProductPayload,
  ProductAttributeForm,
  ProductClassificationForm,
  ProductVariantForm,
  ShippingProviderOption,
} from "../../features/products/types";
import "./CreateProductPage.css";

type ProductImageItem = {
  id: string;
  file: File;
  previewUrl: string;
};

type VariantCombination = {
  key: string;
  label: string;
  options: Array<{
    classificationName: string;
    optionName: string;
  }>;
  suggestedSku: string;
};

type ValidationResult = {
  section: string;
  message: string;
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

const DEFAULT_PREFIX = "PL";

export function CreateProductPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { shop } = useSellerPortal();

  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [brands, setBrands] = useState<BrandOption[]>([]);
  const [shippingProviders, setShippingProviders] = useState<ShippingProviderOption[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingBrands, setLoadingBrands] = useState(true);
  const [loadingShippingProviders, setLoadingShippingProviders] = useState(true);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [brandError, setBrandError] = useState<string | null>(null);
  const [shippingProviderError, setShippingProviderError] = useState<string | null>(null);

  const [productName, setProductName] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [gtin, setGtin] = useState("");
  const [originCountry, setOriginCountry] = useState("");
  const [warrantyType, setWarrantyType] = useState("");
  const [warrantyPeriod, setWarrantyPeriod] = useState("");
  const [manufacturingDate, setManufacturingDate] = useState("");
  const [isPreorder, setIsPreorder] = useState(false);
  const [preorderDays, setPreorderDays] = useState("");

  const [packageLength, setPackageLength] = useState("");
  const [packageWidth, setPackageWidth] = useState("");
  const [packageHeight, setPackageHeight] = useState("");
  const [packageWeight, setPackageWeight] = useState("");

  const [attributes, setAttributes] = useState<ProductAttributeForm[]>([EMPTY_ATTRIBUTE()]);
  const [classifications, setClassifications] = useState<ProductClassificationForm[]>([
    EMPTY_CLASSIFICATION(),
  ]);
  const [skuPrefix, setSkuPrefix] = useState(DEFAULT_PREFIX);

  const [productImages, setProductImages] = useState<ProductImageItem[]>([]);
  const [shippingProviderIds, setShippingProviderIds] = useState<string[]>([]);
  const [shippingProviderQuery, setShippingProviderQuery] = useState("");

  const [variantState, setVariantState] = useState<Record<string, ProductVariantForm>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function loadCatalogs() {
      setLoadingCategories(true);
      setLoadingBrands(true);
      setLoadingShippingProviders(true);
      setCategoryError(null);
      setBrandError(null);
      setShippingProviderError(null);

      try {
        const [categoryResponse, brandResponse, shippingProviderResponse] = await Promise.all([
          getProductCategories(),
          getBrands(),
          getShippingProviders(),
        ]);
        if (!mounted) {
          return;
        }

        setCategories(flattenCategories(categoryResponse));
        setBrands(brandResponse);
        setShippingProviders(shippingProviderResponse);
      } catch (error) {
        if (!mounted) {
          return;
        }

        const message = error instanceof Error ? error.message : i18n.t("productForm.catalogLoadError");
        setCategoryError(message);
        setBrandError(message);
        setShippingProviderError(message);
      } finally {
        if (mounted) {
          setLoadingCategories(false);
          setLoadingBrands(false);
          setLoadingShippingProviders(false);
        }
      }
    }

    void loadCatalogs();

    return () => {
      mounted = false;
    };
  }, [i18n]);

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
      const next: Record<string, ProductVariantForm> = {};

      for (const combo of generatedVariants) {
        const existing = current[combo.key];
        next[combo.key] =
          existing ??
          ({
            key: combo.key,
            sku: combo.suggestedSku,
            price: "",
            stockQuantity: "",
            variantImage: null,
            variantImagePreview: null,
          } satisfies ProductVariantForm);
      }

      return next;
    });
  }, [generatedVariants]);

  const summary = useMemo(
    () => ({
      images: productImages.length,
      attributes: attributes.filter((item) => item.attributeName.trim() || item.attributeValue.trim()).length,
      classifications: classifications.filter((item) => item.classificationName.trim()).length,
      variants: generatedVariants.length,
      shippingProviders: shippingProviderIds.length,
    }),
    [attributes, classifications, generatedVariants.length, productImages.length, shippingProviderIds.length],
  );

  const validation = useMemo(() => {
    const issues: ValidationResult[] = [];

    if (!shop?.shopId) {
      issues.push({ section: "shop", message: t("productForm.validation.shop") });
    }

    if (!productName.trim()) {
      issues.push({ section: "info", message: t("productForm.validation.name") });
    }

    if (!categoryId.trim()) {
      issues.push({ section: "info", message: t("productForm.validation.category") });
    }

    const attributeIssues = attributes.some(
      (item) => item.attributeName.trim() && !item.attributeValue.trim(),
    );
    if (attributeIssues) {
      issues.push({ section: "attributes", message: t("productForm.validation.attribute") });
    }

    if (isPreorder && !preorderDays.trim()) {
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

    const duplicateSkus = hasDuplicateSku(Object.values(variantState).map((variant) => variant.sku.trim()));
    if (duplicateSkus) {
      issues.push({ section: "variants", message: t("productForm.validation.duplicateSku") });
    }

    const anyMissingVariantFields = Object.values(variantState).some((variant) => {
      if (!variant.sku.trim()) return true;
      if (!variant.price.trim()) return true;
      if (!variant.stockQuantity.trim()) return true;
      return false;
    });
    if (anyMissingVariantFields && generatedVariants.length > 0) {
      issues.push({ section: "variants", message: t("productForm.validation.variant") });
    }

    const shippingValues = [packageLength, packageWidth, packageHeight, packageWeight];
    const shippingHasAny = shippingValues.some((value) => value.trim().length > 0);
    const shippingHasAll = shippingValues.every((value) => value.trim().length > 0);
    if (shippingHasAny && !shippingHasAll) {
      issues.push({ section: "shipping", message: t("productForm.validation.shipping") });
    }

    return issues;
  }, [
    attributes,
    categoryId,
    classifications,
    generatedVariants.length,
    isPreorder,
    packageHeight,
    packageLength,
    packageWeight,
    packageWidth,
    preorderDays,
    productName,
    shop?.shopId,
    t,
    variantState,
  ]);

  function addAttribute() {
    setAttributes((current) => [...current, EMPTY_ATTRIBUTE()]);
  }

  function updateAttribute(id: string, patch: Partial<ProductAttributeForm>) {
    setAttributes((current) =>
      current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    );
  }

  function removeAttribute(id: string) {
    setAttributes((current) => (current.length === 1 ? [EMPTY_ATTRIBUTE()] : current.filter((item) => item.id !== id)));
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

  async function handleProductImageInput(files: FileList | null) {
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

  function updateVariant(key: string, patch: Partial<ProductVariantForm>) {
    setVariantState((current) => ({
      ...current,
      [key]: {
        ...current[key],
        ...patch,
      },
    }));
  }

  async function handleVariantImageChange(key: string, file: File | null) {
    if (!file) {
      const currentPreview = variantState[key]?.variantImagePreview;
      if (currentPreview) {
        URL.revokeObjectURL(currentPreview);
      }
      updateVariant(key, { variantImage: null, variantImagePreview: null });
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    const currentPreview = variantState[key]?.variantImagePreview;
    if (currentPreview) {
      URL.revokeObjectURL(currentPreview);
    }
    updateVariant(key, { variantImage: file, variantImagePreview: previewUrl });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    if (validation.length > 0) {
      setSubmitError(validation[0].message);
      return;
    }

    if (!shop?.shopId) {
      setSubmitError(t("productForm.validation.shop"));
      return;
    }

    setSubmitting(true);

    try {
      const payload = buildPayload({
        shopId: shop.shopId,
        categoryId,
        brandId,
        productName,
        description,
        gtin,
        originCountry,
        warrantyType,
        warrantyPeriod,
        manufacturingDate,
        isPreorder,
        preorderDays,
        attributes,
        classifications,
        generatedVariants,
        variantState,
        packageLength,
        packageWidth,
        packageHeight,
        packageWeight,
        shippingProviderIds,
      });

      const formData = new FormData();
      formData.append("product", JSON.stringify(payload));

      productImages.forEach((item) => {
        formData.append("productImages", item.file);
      });

      Object.values(variantState).forEach((variant) => {
        if (variant.variantImage) {
          formData.append(`variantImages[${variant.sku.trim()}]`, variant.variantImage);
        }
      });

      await createProduct(formData);
      navigate("/products");
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : t("productForm.createError"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="create-product-page">
      <header className="create-product-header surface-card">
        <div>
          <p className="page-kicker">{t("productForm.catalog")}</p>
          <h1>{t("productForm.createTitle")}</h1>
          <p className="page-description">{t("productForm.createDescription")}</p>
        </div>

        <div className="header-actions">
          <button type="button" className="secondary-action" onClick={() => navigate("/products")}>
            {t("productForm.backToList")}
          </button>
          <div className="summary-chip">
            <span>{t("productForm.shop")}</span>
            <strong>{shop?.name ?? t("productForm.noShop")}</strong>
          </div>
        </div>
      </header>

      <div className="create-product-grid">
        <div className="main-column">
          <form className="create-product-form" onSubmit={(event) => void handleSubmit(event)}>
            <section className="form-panel">
              <div className="panel-heading">
                <div>
                  <p className="panel-kicker">{t("productForm.sectionBasic")}</p>
                  <h2>{t("productDetail.basicInfo")}</h2>
                </div>
                <span className="panel-badge">{shop?.shopId ?? t("productForm.noShop")}</span>
              </div>

              <div className="form-grid two-col">
                <label className="field">
                  <span>{t("productForm.name")}</span>
                  <input
                    className="form-control"
                    value={productName}
                    onChange={(event) => setProductName(event.target.value)}
                    placeholder={t("productForm.namePlaceholder")}
                    required
                  />
                </label>

                <label className="field">
                  <span>{t("productForm.category")}</span>
                  <select
                    className="form-control"
                    value={categoryId}
                    onChange={(event) => setCategoryId(event.target.value)}
                    disabled={loadingCategories}
                    required
                  >
                    <option value="">
                      {loadingCategories ? t("productForm.loadingCategories") : t("productForm.selectCategory")}
                    </option>
                    {categories.map((category) => (
                      <option key={category.categoryId} value={category.categoryId}>
                        {category.categoryPath || category.categoryName}
                      </option>
                    ))}
                  </select>
                  {categoryError ? <span className="field-note error">{categoryError}</span> : null}
                </label>

                <label className="field">
                  <span>{t("productForm.brand")}</span>
                  <select
                    className="form-control"
                    value={brandId}
                    onChange={(event) => setBrandId(event.target.value)}
                    disabled={loadingBrands}
                  >
                    <option value="">
                      {loadingBrands ? t("productForm.loadingBrands") : t("productForm.selectBrand")}
                    </option>
                    {brands.map((brand) => (
                      <option key={brand.brandId} value={brand.brandId}>
                        {brand.brandName}
                      </option>
                    ))}
                  </select>
                  {brandError ? <span className="field-note error">{brandError}</span> : null}
                </label>

                <label className="field">
                  <span>{t("productForm.gtin")}</span>
                  <input
                    className="form-control"
                    value={gtin}
                    onChange={(event) => setGtin(event.target.value)}
                    placeholder={t("productForm.gtinPlaceholder")}
                  />
                </label>

                <label className="field">
                  <span>{t("productForm.origin")}</span>
                  <input
                    className="form-control"
                    value={originCountry}
                    onChange={(event) => setOriginCountry(event.target.value)}
                    placeholder={t("productForm.originPlaceholder")}
                  />
                </label>

                <label className="field">
                  <span>{t("productForm.warrantyType")}</span>
                  <input
                    className="form-control"
                    value={warrantyType}
                    onChange={(event) => setWarrantyType(event.target.value)}
                    placeholder={t("productForm.warrantyTypePlaceholder")}
                  />
                </label>

                <label className="field">
                  <span>{t("productForm.warrantyPeriod")}</span>
                  <input
                    className="form-control"
                    value={warrantyPeriod}
                    onChange={(event) => setWarrantyPeriod(event.target.value)}
                    placeholder={t("productForm.warrantyPeriodPlaceholder")}
                  />
                </label>

                <label className="field">
                  <span>{t("productForm.manufactureDate")}</span>
                  <input
                    className="form-control"
                    type="date"
                    value={manufacturingDate}
                    onChange={(event) => setManufacturingDate(event.target.value)}
                  />
                </label>

                <label className="field checkbox-field">
                  <input
                    type="checkbox"
                    checked={isPreorder}
                    onChange={(event) => setIsPreorder(event.target.checked)}
                  />
                  <span>{t("productForm.preorder")}</span>
                </label>

                <label className="field">
                  <span>{t("productForm.preorderDays")}</span>
                  <input
                    className="form-control"
                    type="number"
                    min="0"
                    value={preorderDays}
                    onChange={(event) => setPreorderDays(event.target.value)}
                    placeholder="7"
                    disabled={!isPreorder}
                  />
                </label>
              </div>

              <label className="field">
                <span>{t("productForm.description")}</span>
                <textarea
                  className="form-control"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder={t("productForm.descriptionPlaceholder")}
                  rows={6}
                />
              </label>
            </section>

            <section className="form-panel">
              <div className="panel-heading">
                <div>
                  <p className="panel-kicker">{t("productForm.sectionImages")}</p>
                  <h2>{t("productForm.uploadImages")}</h2>
                </div>
                <span className="panel-badge">{t("productForm.fileCount", { count: productImages.length })}</span>
              </div>

              <div
                className={`dropzone ${dragActive ? "active" : ""}`}
                onDragEnter={(event) => {
                  event.preventDefault();
                  setDragActive(true);
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragActive(false);
                  void handleProductImageInput(event.dataTransfer.files);
                }}
              >
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(event) => void handleProductImageInput(event.target.files)}
                />
                <div>
                  <strong>{t("productForm.chooseImages")}</strong>
                  <p>{t("productForm.imageHint")}</p>
                </div>
              </div>

              {productImages.length > 0 ? (
                <div className="image-grid">
                  {productImages.map((item) => (
                    <figure key={item.id} className="image-card">
                      <img src={item.previewUrl} alt={item.file.name} />
                      <button
                        type="button"
                        className="chip-remove"
                        onClick={() => removeProductImage(item.id)}
                        aria-label={t("productForm.removeImage")}
                      >
                        {t("productForm.removeImage")}
                      </button>
                      <figcaption>{item.file.name}</figcaption>
                    </figure>
                  ))}
                </div>
              ) : (
                <p className="empty-hint">{t("productForm.noImages")}</p>
              )}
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
                    <input
                      className="form-control"
                      value={attribute.attributeName}
                      onChange={(event) =>
                        updateAttribute(attribute.id, { attributeName: event.target.value })
                      }
                      placeholder={t("productForm.attributeNamePlaceholder")}
                    />
                    <input
                      className="form-control"
                      value={attribute.attributeValue}
                      onChange={(event) =>
                        updateAttribute(attribute.id, { attributeValue: event.target.value })
                      }
                      placeholder={t("productForm.attributeValuePlaceholder")}
                    />
                    <button type="button" className="danger-action" onClick={() => removeAttribute(attribute.id)}>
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
                  <h2>{t("productForm.generateVariants")}</h2>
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
                  placeholder="PL"
                />
                <span className="field-note">
                  {t("productForm.skuHint", { pattern: "{PREFIX}-{OPTION1}-{OPTION2}" })}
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
                                placeholder={t("productForm.optionPlaceholder")}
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
                  <h2>{t("productDetail.generatedVariants")}</h2>
                </div>
                <span className="panel-badge">
                  {t("productForm.combinationCount", { count: generatedVariants.length })}
                </span>
              </div>

              {generatedVariants.length === 0 ? (
                <p className="empty-hint">
                  {t("productForm.emptyVariantsCreate")}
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
                          <th key={column}>{column}</th>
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
                              <td
                                key={`${combo.key}-${option.classificationName}-${option.optionName}`}
                                className="variant-option-cell"
                              >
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
                                {variant.variantImagePreview ? (
                                  <img src={variant.variantImagePreview} alt={combo.label} />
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
                <span className="panel-badge">{t("productForm.optional")}</span>
              </div>

              <div className="form-grid two-col">
                <label className="field">
                  <span>{t("productForm.length")}</span>
                  <input
                    className="form-control"
                    type="number"
                    min="0"
                    step="0.01"
                    value={packageLength}
                    onChange={(event) => setPackageLength(event.target.value)}
                    placeholder="15"
                  />
                </label>
                <label className="field">
                  <span>{t("productForm.width")}</span>
                  <input
                    className="form-control"
                    type="number"
                    min="0"
                    step="0.01"
                    value={packageWidth}
                    onChange={(event) => setPackageWidth(event.target.value)}
                    placeholder="7"
                  />
                </label>
                <label className="field">
                  <span>{t("productForm.height")}</span>
                  <input
                    className="form-control"
                    type="number"
                    min="0"
                    step="0.01"
                    value={packageHeight}
                    onChange={(event) => setPackageHeight(event.target.value)}
                    placeholder="1"
                  />
                </label>
                <label className="field">
                  <span>{t("productForm.weight")}</span>
                  <input
                    className="form-control"
                    type="number"
                    min="0"
                    step="1"
                    value={packageWeight}
                    onChange={(event) => setPackageWeight(event.target.value)}
                    placeholder="500"
                  />
                </label>
              </div>

              <div className="field">
                <span>{t("productForm.shippingProviders")}</span>
                <input
                  className="form-control"
                  value={shippingProviderQuery}
                  onChange={(event) => setShippingProviderQuery(event.target.value)}
                  placeholder="Tim shipping provider..."
                />
                <div className="provider-picker">
                  {loadingShippingProviders ? (
                    <p className="field-note">{t("productForm.loadingProviders")}</p>
                  ) : (
                    shippingProviders
                      .filter((provider) => provider.isEnabled !== false)
                      .filter((provider) =>
                        provider.providerName.toLowerCase().includes(shippingProviderQuery.trim().toLowerCase()),
                      )
                      .map((provider) => {
                        const selected = shippingProviderIds.includes(provider.providerId);
                        return (
                          <label key={provider.providerId} className={`provider-option ${selected ? "selected" : ""}`}>
                            <input
                              type="checkbox"
                              checked={selected}
                              onChange={(event) => {
                                setShippingProviderIds((current) =>
                                  event.target.checked
                                    ? Array.from(new Set([...current, provider.providerId]))
                                    : current.filter((id) => id !== provider.providerId),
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
                {shippingProviderError ? (
                  <span className="field-note error">{shippingProviderError}</span>
                ) : null}
              </div>
            </section>

            {submitError ? <div className="alert error">{submitError}</div> : null}

            <div className="submit-bar">
              <button type="button" className="secondary-action" onClick={() => navigate("/products")}>
                {t("common.cancel")}
              </button>
              <button type="submit" className="primary-action" disabled={submitting}>
                {submitting ? t("productForm.creating") : t("productForm.create")}
              </button>
            </div>
          </form>
        </div>

        <aside className="side-column">
          <div className="sticky-card surface-card">
            <p className="panel-kicker">{t("productForm.overview")}</p>
            <h2>{t("productForm.formStatus")}</h2>

            <div className="stat-list">
              <div>
                <span>{t("productForm.images")}</span>
                <strong>{summary.images}</strong>
              </div>
              <div>
                <span>{t("productForm.attributes")}</span>
                <strong>{summary.attributes}</strong>
              </div>
              <div>
                <span>{t("productForm.classifications")}</span>
                <strong>{summary.classifications}</strong>
              </div>
              <div>
                <span>{t("productForm.variants")}</span>
                <strong>{summary.variants}</strong>
              </div>
              <div>
                <span>{t("productForm.shippingProviders")}</span>
                <strong>{summary.shippingProviders}</strong>
              </div>
            </div>

            <div className="status-stack">
              {validation.length === 0 ? (
                <span className="status-ok">{t("productForm.ready")}</span>
              ) : (
                validation.map((issue) => (
                  <span key={`${issue.section}-${issue.message}`} className="status-warn">
                    {issue.message}
                  </span>
                ))
              )}
            </div>

            <div className="preview-box">
              <p className="panel-kicker">{t("productForm.submitPayload")}</p>
              <code>
                {t("productForm.submitPayloadSummary", {
                  productImages: productImages.length,
                  variantImages: generatedVariants.length,
                })}
              </code>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function buildPayload(params: {
  shopId: string;
  categoryId: string;
  brandId: string;
  productName: string;
  description: string;
  gtin: string;
  originCountry: string;
  warrantyType: string;
  warrantyPeriod: string;
  manufacturingDate: string;
  isPreorder: boolean;
  preorderDays: string;
  attributes: ProductAttributeForm[];
  classifications: ProductClassificationForm[];
  generatedVariants: VariantCombination[];
  variantState: Record<string, ProductVariantForm>;
  packageLength: string;
  packageWidth: string;
  packageHeight: string;
  packageWeight: string;
  shippingProviderIds: string[];
}): CreateProductPayload {
  const {
    shopId,
    categoryId,
    brandId,
    productName,
    description,
    gtin,
    originCountry,
    warrantyType,
    warrantyPeriod,
    manufacturingDate,
    isPreorder,
    preorderDays,
    attributes,
    classifications,
    generatedVariants,
    variantState,
    packageLength,
    packageWidth,
    packageHeight,
    packageWeight,
    shippingProviderIds,
  } = params;

  return {
    shopId,
    categoryId: categoryId.trim() || null,
    brandId: brandId.trim() || null,
    productName: productName.trim(),
    description: description.trim() || null,
    gtin: gtin.trim() || null,
    originCountry: originCountry.trim() || null,
    warrantyType: warrantyType.trim() || null,
    warrantyPeriod: warrantyPeriod.trim() || null,
    manufacturingDate: manufacturingDate || null,
    isPreorder,
    preorderDays: isPreorder ? toNullableNumber(preorderDays) : null,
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
        classificationLevel: classification.classificationLevel,
        options: classification.options
          .filter((option) => option.optionName.trim())
          .map((option) => ({
            optionName: option.optionName.trim(),
            optionImage: option.optionImage || null,
            displayOrder: Number(option.displayOrder) || 1,
          })),
      })),
    variants: generatedVariants.map((combo) => {
      const variant = variantState[combo.key];
      return {
        sku: variant.sku.trim(),
        price: Number(variant.price),
        stockQuantity: Number(variant.stockQuantity),
        variantImage: null,
        options: combo.options,
      };
    }),
    shipping: hasAnyValue([packageLength, packageWidth, packageHeight, packageWeight])
      ? {
          packageLength: toNullableNumber(packageLength),
          packageWidth: toNullableNumber(packageWidth),
          packageHeight: toNullableNumber(packageHeight),
          packageWeight: toNullableInteger(packageWeight),
        }
      : null,
    shippingProviderIds: shippingProviderIds.filter((providerId) => providerId.trim().length > 0),
  };
}

function buildVariantCombinations(
  classifications: ProductClassificationForm[],
  skuPrefix: string,
): VariantCombination[] {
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

  return selectedClassifications.reduce<VariantCombination[]>(
    (accumulator, classification, classificationIndex) => {
      if (classificationIndex === 0) {
        return classification.options.map((option) => {
          const key = buildCombinationKey([
            { classificationId: classification.classificationId, optionId: option.id },
          ]);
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

      const nextCombinations: VariantCombination[] = [];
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
            parseCombinationKey(current.key).concat({
              classificationId: classification.classificationId,
              optionId: option.id,
            }),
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
    },
    [],
  );
}

function buildCombinationKey(
  items: Array<{ classificationId: string; optionId: string }>,
): string {
  return items
    .map((item) => `${item.classificationId}:${item.optionId}`)
    .sort()
    .join("|");
}

function parseCombinationKey(
  key: string,
): Array<{ classificationId: string; optionId: string }> {
  if (!key) {
    return [];
  }

  return key.split("|").map((part) => {
    const [classificationId, optionId] = part.split(":");
    return {
      classificationId,
      optionId,
    };
  });
}

function buildSku(prefix: string, optionNames: string[]): string {
  const cleanPrefix = normalizeSkuPart(prefix || DEFAULT_PREFIX);
  const parts = optionNames
    .map((value) => normalizeSkuPart(value))
    .filter((value) => value.length > 0);

  return [cleanPrefix, ...parts].filter(Boolean).join("-");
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

function hasDuplicateSku(values: string[]) {
  const seen = new Set<string>();
  for (const value of values) {
    if (!value) {
      continue;
    }
    if (seen.has(value)) {
      return true;
    }
    seen.add(value);
  }
  return false;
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

function flattenCategories(categories: CategoryOption[]): CategoryOption[] {
  const result: CategoryOption[] = [];

  function walk(category: CategoryOption) {
    result.push(category);
    category.children?.forEach(walk);
  }

  categories.forEach(walk);
  return result;
}
