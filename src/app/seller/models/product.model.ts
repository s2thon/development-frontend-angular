// src/app/seller/models/product.model.ts
export interface SellerProduct {
  id?: number;
  name: string;
  description: string;
  price: number;
  stock: number;
  imageUrl: string; // string tipinde
  categoryId: number;
  sellerId?: number; // Opsiyonel
}
