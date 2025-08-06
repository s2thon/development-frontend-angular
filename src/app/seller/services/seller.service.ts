// src/app/seller/services/seller.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, throwError, of } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';

import { SellerProduct } from '../models/product.model';
import { SellerOrder } from '../models/order.model'; // Order modelini import et
import { DashboardData } from '../models/dashboard.model';
import { AuthService } from '../../services/auth.service';
import { environment } from '../../../environments/environment';
import { Category } from '../../models/category.model';

@Injectable({
  providedIn: 'root',
})
export class SellerService {
  private baseUrl = `${environment.apiUrl}`; // /api

  constructor(private http: HttpClient, private auth: AuthService) {}

  // Yardımcı metotlar
  private getSellerId(): number {
    const id = this.auth.getUserId();
    if (id === null) {
      // Eğer satıcı ID'si yoksa, isteği hiç yapmamak daha güvenli.
      // Hata fırlatmak, component'lerin bunu yakalamasını sağlar.
      throw new Error(
        'Seller ID not found. User may not be logged in or is not a seller.'
      );
    }
    return +id;
  }

  private getAuthHeaders(): HttpHeaders {
    const token = this.auth.getToken();
    return new HttpHeaders({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    });
  }

  // Ürün işlemleri - Çalışan versiyonlar
  getProducts(): Observable<SellerProduct[]> {
    try {
      const sellerId = this.getSellerId();
      const headers = this.getAuthHeaders();

      // Doğrudan tüm ürünleri çekip client-side filtreleme yap
      return this.http
        .get<SellerProduct[]>(`${this.baseUrl}/products/seller/${sellerId}`, {
          headers,
        })
        .pipe(
          map((products) => {
            // Sadece bu satıcıya ait ürünleri filtrele
            return products.map((p) => ({
              ...p,
              image:
                p.imageUrl ||
                'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAMAAAD04JH5AAAAPFBMVEXm5ub////l5eX4+Pjo6Oj8/Pzr6+vv7+/z8/P19fXi4uL6+vowMDDR0dGjo6OQkJB6enpISEgZGRkAAABlEZAyAAABDUlEQVR4nO3Wi3KCQBAEUFgXkKcK//+tMcYYF9IdM5XOVPc5C1XT093sDgEAAAAAAAAAAAAAAMA/Yt2rlnJXnaTvutPlrJS7OElbfqplW8pdnaQumer0VHf5zL/EctNnLlJ8Kud259cubQ9JbYoL2Xblr6Y16so0mtK02laXnOUibX8xTurWcZC1SdpkltNz79KzzDLKKOvIrL22R+fSZB+ZbJW0jCzn0wnGPPOX4f6ULOtxa7Pcnv3UzC/TE1fL6WR5jn+w+ozk+uXp3nr+NE/zU5bp7Xr4/C5Je3w1W/nnfvtZbh9LP8OafEeWt7VHlnYjF6tSfl3vNrWk5z99JgEAAAAAAAAAAAAAAH7HGzqWEUdPRVuxAAAAAElFTkSuQmCC',
            }));
          }),
          tap((products) =>
            console.log(
              `${products.length} products fetched for seller ${sellerId}`
            )
          ),
          catchError(this.handleError<SellerProduct[]>('getProducts', []))
        );
    } catch (error) {
      // getSellerId hata fırlatırsa, bunu bir Observable hatasına çevir.
      return throwError(() => error);
    }
  }

  /**
   * Yeni ürün oluştur. Backend, sellerId'yi JWT token'dan almalı.
   * Frontend'in göndermesi güvenlik açığı yaratabilir.
   * Ancak mevcut yapıyı koruyarak gönderiyoruz.
   */
  createProduct(product: Partial<SellerProduct>): Observable<SellerProduct> {
    const headers = this.getAuthHeaders();
    // Not: Normalde backend, isteği yapan kullanıcının ID'sini token'dan alır.
    // Frontend'den sellerId göndermek bir güvenlik riski olabilir.
    // Şimdilik ProductController'ınızın beklediği gibi gönderiyoruz.
    const payload = { ...product, sellerId: this.getSellerId() };

    return this.http
      .post<SellerProduct>(`${this.baseUrl}/products`, payload, { headers })
      .pipe(
        tap((created) => console.log('Product created:', created)),
        catchError(this.handleError<SellerProduct>('createProduct'))
      );
  }

  // Ürün güncelleme
  updateProduct(
    id: number,
    product: Partial<SellerProduct>
  ): Observable<SellerProduct> {
    const headers = this.getAuthHeaders();
    return this.http
      .put<SellerProduct>(`${this.baseUrl}/products/${id}`, product, {
        headers,
      })
      .pipe(
        tap((updated) => console.log('Product updated:', updated)),
        catchError(this.handleError<SellerProduct>('updateProduct'))
      );
  }

  // Ürün silme
  deleteProduct(id: number): Observable<void> {
    const headers = this.getAuthHeaders();
    return this.http
      .delete<void>(`${this.baseUrl}/products/${id}`, { headers })
      .pipe(
        tap(() => console.log(`Product ${id} deleted`)),
        catchError(this.handleError<void>('deleteProduct'))
      );
  }

  // --- Sipariş İşlemleri ---
  // Bu kısımlar backend endpoint'lerinize bağlı, şimdilik varsayımsal olarak doğru kabul ediyorum.

  getOrders(): Observable<SellerOrder[]> {
    const sellerId = this.getSellerId();
    const headers = this.getAuthHeaders();
    return this.http
      .get<SellerOrder[]>(`${this.baseUrl}/orders/seller/${sellerId}`, {
        headers,
      })
      .pipe(
        tap((orders) =>
          console.log(`${orders.length} orders loaded for seller ${sellerId}`)
        ),
        catchError(this.handleError<SellerOrder[]>('getOrders', []))
      );
  }

  // ✅ Siparişi Onayla - eksik metod
  approveOrder(orderId: number): Observable<SellerOrder> {
    const sellerId = this.getSellerId();
    const headers = this.getAuthHeaders();

    return this.http
      .put<SellerOrder>(
        `${this.baseUrl}/orders/${orderId}/approve`,
        { sellerId },
        { headers }
      )
      .pipe(
        tap(() => console.log(`Order ${orderId} approved`)),
        catchError(this.handleError<SellerOrder>('approveOrder'))
      );
  }

  // ❌ Siparişi Reddet - eksik metod
  rejectOrder(orderId: number, reason: string = ''): Observable<SellerOrder> {
    const sellerId = this.getSellerId();
    const headers = this.getAuthHeaders();

    return this.http
      .put<SellerOrder>(
        `${this.baseUrl}/orders/${orderId}/reject`,
        { sellerId, reason },
        { headers }
      )
      .pipe(
        tap(() => console.log(`Order ${orderId} rejected`)),
        catchError(this.handleError<SellerOrder>('rejectOrder'))
      );
  }

  // Dashboard verileri getirme metodu
  getDashboard(): Observable<DashboardData> {
    const sellerId = this.getSellerId();
    const headers = this.getAuthHeaders();

    // Burada endpoint yanlış olabilir - URL düzeltilmeli
    return this.http
      .get<DashboardData>(
        `${this.baseUrl}/sellers/${sellerId}/dashboard`, // Hata olabilir
        { headers }
      )
      .pipe(
        tap((data) => console.log('Dashboard data fetched:', data)),
        catchError(this.handleError<DashboardData>('getDashboardData'))
      );
  }

  // Kategori verilerini normalize et
  /**
   * Kategorileri getir. Karmaşık normalleştirmeye gerek yok.
   * Bu işi `CategoryService` de yapabilir. Tekrarı önlemek adına
   * `CategoryService`'i buraya inject edip onu kullanmak daha iyi bir pratiktir.
   */
  getCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(`${this.baseUrl}/categories`).pipe(
      tap((categories) =>
        console.log('Categories fetched for seller panel:', categories)
      ),
      catchError(this.handleError<Category[]>('getCategories', []))
    );
  }

  /**
   * Tekrarlanan hata yönetimi kodunu önlemek için merkezi bir hata yöneticisi.
   * @param operation - Hata veren operasyonun adı (örn: 'getProducts')
   * @param result - Hata durumunda döndürülecek varsayılan sonuç
   */
  private handleError<T>(operation = 'operation', result?: T) {
    return (error: any): Observable<T> => {
      console.error(`${operation} failed: ${error.message}`, error);
      // Uygulamanın çökmemesi için varsayılan bir sonuç döndür
      return throwError(
        () => new Error(`${operation} failed. Please try again later.`)
      );
    };
  }
}
