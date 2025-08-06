// src/app/services/product.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, forkJoin, map, switchMap } from 'rxjs';
import { Product } from '../models/product.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ProductService {
  // Public (herkesin görebileceği) ürün endpoint’i
  private publicBase = `${environment.apiUrl}/products`;
  // Seller (sadece satıcıların kullanacağı) endpoint’i
  private sellerBase = `${environment.apiUrl}/seller/products`;

  // Add a categories map
  private categoryMap: { [key: number]: string } = {
    1: 'Smartphones',
    2: 'Laptops',
    3: 'Cameras',
    4: 'Fashion',
    5: 'Watches',
    6: 'Home Appliances',
    7: 'Books',
    8: 'Sports',
    9: 'Gaming',
    10: 'Monitors',
    11: 'Cosmetics',
    12: 'Supermarket',
    13: 'Toys',
    14: 'Others',
  };

  constructor(private http: HttpClient) {}

  //1) GET /api/products  - Ana sayfa: sadece aktif ürünleri, yorumları ve ortalama puanı ile getir
  getProducts(filters: {
    categoryId?: number | null /* gelecekte eklenecek diğer filtreler... */;
  }): Observable<Product[]> {
    let params = new HttpParams();

    if (filters.categoryId) {
      params = params.set('categoryId', filters.categoryId.toString());
    }

    // Gelecekte minPrice, maxPrice gibi filtreler de buraya eklenebilir.
    // if (filters.minPrice) { params = params.set('minPrice', filters.minPrice.toString()); }
    // if (filters.maxPrice) { params = params.set('maxPrice', filters.maxPrice.toString()); }

    // Tek bir API isteği ile filtrelenmiş ürün listesini alıyoruz.
    return this.http.get<Product[]>(this.publicBase, { params });
  }

  /**
   * MANTIKSAL SADELEŞTİRME
   * Ürün detayını çekerken ekstradan yorumları çekmeye gerek yok.
   * Backend DTO'su bu bilgiyi zaten içeriyor.
   * @param id Ürün ID'si
   */
  getProductById(id: number): Observable<Product> {
    return this.http.get<Product>(`${this.publicBase}/${id}`);
  }
  //3) GET /api/seller/products - Seller paneli: kendi ürünlerin
  getSellerProducts(): Observable<Product[]> {
    return this.http.get<Product[]>(this.sellerBase);
  }

  //4) POST /api/seller/products - Satıcı yeni ürün ekler
  createProduct(product: Partial<Product>): Observable<Product> {
    return this.http.post<Product>(this.sellerBase, product);
  }

  //5) PUT /api/seller/products/{id} - Satıcı mevcut ürünü günceller
  updateProduct(id: number, product: Partial<Product>): Observable<Product> {
    return this.http.put<Product>(`${this.sellerBase}/${id}`, product);
  }

  //6) DELETE /api/seller/products/{id}- Satıcı ürünü siler
  deleteProduct(id: number): Observable<void> {
    return this.http.delete<void>(`${this.sellerBase}/${id}`);
  }
}
