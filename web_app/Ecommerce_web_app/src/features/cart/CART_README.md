# Shopping Cart Feature Documentation

## Overview
This cart feature provides a complete shopping cart system for your e-commerce application, including components for viewing, adding, updating, and removing items from the cart.

## Components

### 1. **CartPage** (CartPage.tsx)
Main cart display page showing all items in the cart with quantity controls and checkout option.

**Usage:**
```tsx
import { CartPage } from '@/features/cart';

<Route path="/cart" element={<CartPage />} />
```

**Features:**
- Display all cart items
- Update item quantities
- Remove items from cart
- Clear entire cart
- Order summary with total price
- Checkout button
- Empty cart state

### 2. **AddToCartButton** (AddToCartButton.tsx)
Button component to add products to cart from product pages.

**Usage:**
```tsx
import { AddToCartButton } from '@/features/cart';

<AddToCartButton 
  productId="123" 
  variantId="456" 
  quantity={1}
  onSuccess={() => alert('Added to cart!')}
  showNotification={true}
/>
```

**Props:**
- `productId` (string) - ID of the product
- `variantId` (string) - ID of the product variant
- `quantity` (number, default: 1) - Quantity to add
- `onSuccess` (function) - Callback when item is added successfully
- `onError` (function) - Callback when error occurs
- `showNotification` (boolean, default: true) - Show notification on success

### 3. **MiniCart** (MiniCart.tsx)
Header cart indicator showing number of items in cart.

**Usage:**
```tsx
import { MiniCart } from '@/features/cart';

// Place in Header.tsx
<MiniCart />
```

**Features:**
- Display item count
- Navigate to cart page on click
- Real-time updates

### 4. **CartItemComponent** (CartItem.tsx)
Individual cart item display with quantity controls.

**Props:**
- `item` (CartItemResponse) - Cart item data
- `onUpdateQuantity` (function) - Handler for quantity updates
- `onRemove` (function) - Handler for item removal
- `isLoading` (boolean) - Loading state

### 5. **CartSummary** (CartSummary.tsx)
Order summary component showing totals and checkout button.

**Props:**
- `totalItems` (number) - Total number of items
- `totalPrice` (number) - Total cart price
- `isLoading` (boolean) - Loading state
- `onCheckout` (function) - Checkout handler
- `onContinueShopping` (function) - Continue shopping handler

## Hooks

### **useCart()**
Main hook for managing cart state and operations.

**Usage:**
```tsx
import { useCart } from '@/features/cart';

const { 
  cart,          // Current cart state
  loading,       // Loading state
  error,         // Error message
  fetchCart,     // Refresh cart
  addToCart,     // Add item to cart
  updateQuantity, // Update item quantity
  removeItem,    // Remove item from cart
  clearCartItems // Clear entire cart
} = useCart();
```

## API Functions

Located in `src/features/cart/api/cartApi.ts`:

```tsx
// Get current cart
getCart(): Promise<CartResponse>

// Add item to cart
addItemToCart(request: CartItemAddRequest): Promise<void>

// Update item quantity
updateItemInCart(request: CartItemUpdateRequest): Promise<void>

// Remove item from cart
removeItemFromCart(request: CartItemRemoveRequest): Promise<void>

// Clear entire cart
clearCart(): Promise<void>
```

## Types

All TypeScript interfaces are in `src/features/cart/types/index.ts`:

```tsx
interface CartItemAddRequest {
  productId: string;
  variantId: string;
  quantity: number;
}

interface CartItemUpdateRequest {
  productId: string;
  variantId: string;
  newQuantity: number;
}

interface CartItemRemoveRequest {
  productId: string;
  variantId: string;
}

interface CartItemResponse {
  productId: string;
  productName: string;
  variantId: string;
  imageUrl: string;
  price: number;
  quantity: number;
  totalPrice: number;
}

interface CartResponse {
  cartId: string;
  userId: string;
  status: CartStatusResponse;
  items: CartItemResponse[];
  totalItems: number;
  totalPrice: number;
  createdAt: string;
  updatedAt: string;
}

enum CartStatusResponse {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}
```

## Integration Steps

### 1. **Add Route in App.tsx**
```tsx
import { CartPage } from '@/features/cart';

<Route path="/cart" element={<CartPage />} />
```

### 2. **Add MiniCart to Header**
```tsx
import { MiniCart } from '@/features/cart';

// In Header.tsx
export const Header: React.FC = () => {
  return (
    <header>
      {/* Other header content */}
      <MiniCart />
    </header>
  );
};
```

### 3. **Add AddToCartButton to Product Components**
```tsx
import { AddToCartButton } from '@/features/cart';

// In product card or product detail page
<AddToCartButton 
  productId={product.productId}
  variantId={variant.id}
  quantity={selectedQuantity}
/>
```

## Styling

All components include:
- **Responsive Design**: Mobile, tablet, and desktop views
- **Tailwind-compatible CSS**: Using custom CSS with Tailwind principles
- **Accessibility**: Proper ARIA labels and keyboard navigation
- **Animations**: Smooth transitions and loading states

### CSS Files:
- `CartPage.css` - Main cart page
- `CartItem.css` - Individual item styling
- `CartSummary.css` - Summary section
- `AddToCartButton.css` - Add to cart button
- `MiniCart.css` - Mini cart indicator

## Error Handling

The cart system includes comprehensive error handling:
- Network error handling with user-friendly messages
- Loading states for better UX
- Retry functionality
- Error notifications

## State Management

The cart uses React Context and Hooks for state management:
- Automatic cart fetching on component mount
- Real-time updates after cart operations
- Error state tracking
- Loading state tracking

## Features

✓ View cart items with images and details
✓ Update item quantities with increment/decrement buttons
✓ Remove individual items from cart
✓ Clear entire cart
✓ Real-time cart total calculations
✓ Add items from product pages
✓ Mini cart indicator in header
✓ Empty cart state
✓ Loading states and error handling
✓ Responsive design for all devices
✓ Accessibility support
✓ Smooth animations and transitions

## Backend API Integration

Ensure your backend API endpoints match these patterns:

```
GET    /api/v1/cart
POST   /api/v1/cart/items          (CartItemAddRequest)
PUT    /api/v1/cart/items          (CartItemUpdateRequest)
DELETE /api/v1/cart/items          (CartItemRemoveRequest)
DELETE /api/v1/cart
```

Each endpoint should return:
```json
{
  "code": 1000,
  "message": "Success",
  "result": { /* data */ }
}
```

## Example Usage

### Complete Product Page Integration
```tsx
import { CartPage, AddToCartButton, useCart } from '@/features/cart';

export const ProductPage: React.FC = () => {
  const { addToCart } = useCart();
  
  return (
    <div>
      <h1>Product Details</h1>
      {/* Product content */}
      <AddToCartButton 
        productId="123" 
        variantId="456"
      />
    </div>
  );
};
```

## Performance Optimization

- Components are optimized with proper memoization
- API calls are debounced where necessary
- Lazy loading of images in cart items
- Efficient state updates

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)
