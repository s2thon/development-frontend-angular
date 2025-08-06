// src/app/models/product.model.ts

import { Review } from './review.model';

export interface Product {
  id: number;
  sellerId?: number;
  name: string;
  description: string; // artık kesin var
  price: number;
  imageUrl?: string;
  stock: number;

  categoryId: number | null;
  categoryName?: string;

  reviews?: Review[];
  rate?: number;
  reviewCount?: number;
}
