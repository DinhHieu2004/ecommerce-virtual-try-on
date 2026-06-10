# Create Product Frontend Requirement

## Overview



The product form supports:

* Product information
* Dynamic attributes
* Dynamic classifications
* Auto-generated variants
* Product images
* Variant images
* Multipart/form-data submit

---

# API Request Format

The API accepts `multipart/form-data`.

## Request Structure

### FormData fields

```text
product -> JSON string
productImages -> multiple files
variantImages[SKU] -> image file
```

Example:

```text
variantImages[PL-BLACK-M]
variantImages[PL-BLACK-L]
```

---

# Product JSON Structure

```json
{
  "shopId": "uuid",
  "categoryId": "uuid",
  "brandId": "uuid",
  "productName": "Áo sơ mi nam cổ tàu",
  "description": "no description",

  "attributes": [],

  "classifications": [],

  "variants": [],

  "shipping": {
    "weight": 0.5,
    "length": 15,
    "width": 7,
    "height": 1
  }
}
```

---

# 1. Product Information Section

## Fields

Render inputs for:

* productName
* description
* categoryId
* brandId
* gtin
* originCountry
* warrantyType
* warrantyPeriod
* manufacturingDate
* isPreorder
* preorderDays

---

# 2. Product Images Section

## Requirement

Allow upload multiple product images.

## UI

* Multiple image upload
* Image preview
* Remove image button
* Drag and drop support

## FormData

```text
productImages -> files[]
```

---

# 3. Attributes Section

## Requirement

Dynamic key-value attributes.

Example:

```json
[
  {
    "attributeName": "Mẫu",
    "attributeValue": "Trơn"
  },
  {
    "attributeName": "Chất Liệu",
    "attributeValue": "Lanh"
  }
]
```

## UI

Each row contains:

* attributeName input
* attributeValue input
* remove button

Support:

* Add attribute
* Remove attribute

Use `useFieldArray`.

---

# 4. Classifications Section

## Overview

Classifications define product variations.

Examples:

* Color
* Size
* Material

Each classification contains options.

---

# Classification Structure

Example:

```json
[
  {
    "classificationName": "Color",
    "classificationLevel": "_1",
    "options": [
      {
        "optionName": "Blue",
        "optionImage": null,
        "displayOrder": 1
      },
      {
        "optionName": "Black",
        "optionImage": null,
        "displayOrder": 2
      }
    ]
  },
  {
    "classificationName": "Size",
    "classificationLevel": "_1",
    "options": [
      {
        "optionName": "M",
        "optionImage": null,
        "displayOrder": 1
      },
      {
        "optionName": "L",
        "optionImage": null,
        "displayOrder": 2
      }
    ]
  }
]
```

---

# Classification UI

## Each Classification

Render:

* classificationName input
* classificationLevel select
* option list

Support:

* Add classification
* Remove classification

---

# Option UI

Each option contains:

* optionName input
* optionImage upload
* displayOrder input

Support:

* Add option
* Remove option

---

# 5. Variant Auto Generation

## Important

Users DO NOT create variants manually.

Variants must be generated automatically using the Cartesian Product of all classification options.

---

# Example

## Input

```text
Color:
- Blue
- Black

Size:
- M
- L
```

## Generated Variants

```text
Blue + M
Blue + L
Black + M
Black + L
```

---

# Variant Structure

Each generated variant must have:

```json
{
  "sku": "PL-BLACK-M",
  "price": 20000000,
  "stockQuantity": 50,
  "variantImage": null,
  "options": [
    {
      "classificationName": "Color",
      "optionName": "Black"
    },
    {
      "classificationName": "Size",
      "optionName": "M"
    }
  ]
}
```

---

# 6. Dynamic Variant UI

## Requirement

After generating combinations, render UI automatically for each variant.

Users only input:

* sku
* price
* stockQuantity
* variant image

---

# Variant UI Example

```text
------------------------------------
Variant: Black / M

SKU:              [ PL-BLACK-M ]
Price:            [            ]
Stock Quantity:   [            ]
Variant Image:    [ Upload ]

------------------------------------
Variant: Black / L

SKU:              [ PL-BLACK-L ]
Price:            [            ]
Stock Quantity:   [            ]
Variant Image:    [ Upload ]
```

---

# Variant Table Requirements

Each variant row/card must display:

* Variant name
* Selected options
* SKU input
* Price input
* Stock quantity input
* Variant image upload

---

# 7. SKU Auto Generation

## Requirement

Automatically generate SKU from selected options.

Format:

```text
{PREFIX}-{COLOR}-{SIZE}
```

Example:

```text
PL-BLACK-M
PL-BLUE-L
```

Users can manually edit SKU.

---

# 8. Variant Regeneration Rules

## Important

When classifications or options change:

* regenerate variants automatically
* preserve existing variant data if combination still exists

---

# Example

## Existing Variant

```text
Black + M
price = 200000
stock = 10
```

## User adds

```text
Size = XL
```

## Result

Keep:

```text
Black + M
```

Add new:

```text
Black + XL
Blue + XL
```

Do NOT lose previous inputs.

---

# 9. Variant Key Strategy

Use stable keys for preserving state.

Example:

```text
Color:Black|Size:M
```

or:

```text
BLACK-M
```

This key is used for:

* preserving form values
* preserving uploaded images
* preventing rerender issues

---

# 10. Variant Image Upload

## Requirement

Each variant has its own image upload.

Store images separately using SKU mapping.

Example:

```text
variantImages[PL-BLACK-M]
variantImages[PL-BLUE-L]
```

---

# 11. Form Submission

## Requirement

Submit using `multipart/form-data`.

---

# Submit Example

```ts
const formData = new FormData();

formData.append(
  "product",
  JSON.stringify(productPayload)
);

productImages.forEach((file) => {
  formData.append("productImages", file);
});

Object.entries(variantImageMap).forEach(([sku, file]) => {
  formData.append(`variantImages[${sku}]`, file);
});
```

---

# 12. Technical Requirements

## Libraries

Use:

* React
* TypeScript
* React Hook Form
* Zod
* TailwindCSS

---

# Form Management

Use:

* useForm
* useFieldArray
* Controller
* useWatch
* useMemo

---

# Performance Requirements

Avoid:

* rerendering all variants
* losing form state
* recalculating unnecessarily

Use memoization for:

* generated combinations
* variant maps

---

# 13. Variant Generation Algorithm

Use Cartesian Product.

---

# Pseudo Code

```ts
function generateVariants(classifications) {
  const result = [];

  function backtrack(index, current) {
    if (index === classifications.length) {
      result.push([...current]);
      return;
    }

    const classification = classifications[index];

    for (const option of classification.options) {
      current.push({
        classificationName:
          classification.classificationName,
        optionName: option.optionName
      });

      backtrack(index + 1, current);

      current.pop();
    }
  }

  backtrack(0, []);

  return result;
}
```

---

# 14. UX Requirements

## Desired User Experience

Flow:

1. User enters classifications
2. User enters options
3. Variants generate automatically in realtime
4. User fills:

   * price
   * stock
   * sku
   * image
5. Submit form

---

# 15. UI Suggestions

## Layout

Suggested sections:

* Product Information
* Product Images
* Attributes
* Classifications
* Generated Variants
* Shipping Information
* Submit Button

---

# 16. Validation Rules

## Product

Required:

* productName
* categoryId
* brandId

---

# Classification

Required:

* classificationName
* at least 1 option

---

# Variant

Required:

* sku
* price
* stockQuantity

---

# 17. Important Notes

## Critical Behavior

* Variant UI is fully dynamic
* Variants are generated automatically
* Users never manually create variants
* Existing variant data must be preserved after regeneration
* Variant images are mapped by SKU
* Form submission uses multipart/form-data

#bạn có thể đọc api create product ở product service để làm chính xác hơn, Các field dạng brandId, categoryId, shippingProviderIds không được nhập UUID thủ công.

Frontend phải hiển thị searchable select/autocomplete.

User chỉ nhìn thấy và chọn bằng tên hiển thị.