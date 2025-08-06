import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, throwError, forkJoin } from 'rxjs';
import { map, catchError, switchMap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { OrderRequest } from '../models/order-request.model';

// Order detaylarının tip tanımı
export interface OrderDetails {
  id: number;
  orderDate: string;
  status: string;
  totalAmount: number;
  items: OrderItemDetails[];
  payment?: {
    id: number;
    method: string;
    status: string;
    date: string;
  };
  shippingAddress?: {
    fullName: string;
    address: string;
    city: string;
    zipCode: string;
    country: string;
    phone: string;
  };
  subtotal?: number;
  shipping?: number;
  tax?: number;
}

export interface OrderItemDetails {
  id: number;
  productId: number;
  productName: string;
  productImage?: string;
  imageUrl?: string; // imageUrl özelliğini ekleyin
  price: number;
  quantity: number;
  refundStatus?: string;
  variant?: string;
}

@Injectable({
  providedIn: 'root'
})
export class OrderService {

  private baseUrl = `${environment.apiUrl}/orders`;

  constructor(private http: HttpClient) { }

  // 🛒 Sipariş oluşturmak için
  createOrder(order: any): Observable<any> {
    return this.http.post(this.baseUrl, order);
  }

  // 🛒 Tüm siparişleri çekmek için
  getAllOrders(): Observable<any[]> {
    return this.http.get<any[]>(this.baseUrl);
  }

  // 🛒 Email'e göre siparişleri çekmek için
  getOrdersByUserEmail(email: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/user/${email}`);
  }

  // 🛒 Kullanıcının tüm siparişlerini email ile silmek
  deleteOrdersByUserEmail(email: string): Observable<any> {
    return this.http.delete(`${this.baseUrl}/user/${email}`);
  }

  // Checkout sonrası sipariş oluşturma
  createOrderAfterCheckout(req: OrderRequest): Observable<any> {
    return this.http.post(`${this.baseUrl}/create-after-checkout`, req);
  }

  // ID'ye göre sipariş detaylarını getir
  getOrderById(id: number): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/${id}`);
  }

  // 👉 Yeni Eklenen - Sipariş detaylarını getir
  getOrderDetails(orderId: number): Observable<OrderDetails> {
    return this.http.get<OrderDetails>(`${this.baseUrl}/${orderId}`).pipe(
      // Önce Observable olarak tüm ürün resimlerini çekelim
      switchMap(order => {
        if (order && order.items && order.items.length > 0) {
          // Ürün resimleri için Observable dizisi oluştur
          const imageObservables = order.items.map(item => {
            // Eğer ürün resmi varsa kullan, yoksa API'den getir
            if (item.productImage) {
              return of(item); // Resim varsa doğrudan öğeyi döndür
            } else {
              // Resim yoksa API'den getir ve öğeyi güncelle
              return this.getProductImageUrl(item.productId).pipe(
                map(imageUrl => ({
                  ...item,
                  productImage: imageUrl || ''
                }))
              );
            }
          });

          // Tüm resim Observable'larını birleştir
          return forkJoin(imageObservables).pipe(
            map(updatedItems => ({
              ...order,
              items: updatedItems
            }))
          );
        }
        
        // Eğer öğeler yoksa veya boşsa, siparişi olduğu gibi döndür
        return of(order);
      }),
      catchError(err => {
        console.error('Error fetching order details:', err);
        return throwError(() => new Error('Sipariş detayları yüklenemedi'));
      })
    );
  }

  // Kullanıcının siparişlerini getir
  getUserOrders(userId: number): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/user/${userId}`);
  }

  // Eğer gerekiyorsa, ürün resimlerini ayrıca çekmek için yardımcı metod
  private getProductImageUrl(productId: number): Observable<string> {
    return this.http.get<any>(`${environment.apiUrl}/products/${productId}`).pipe(
      map(product => product.imageUrl || ''),
      catchError(() => of(''))
    );
  }
}