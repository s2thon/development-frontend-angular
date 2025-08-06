// src/app/admin/services/admin.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { AdminProduct } from '../adminModels/adminProduct.model';
import { AdminOrder } from '../adminModels/adminOrder.model';
import { AdminUser } from '../adminModels/adminUser.model';
import { AdminSellerRequest } from '../adminModels/adminSellerRequest.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AdminService {
  private baseUrl = `${environment.apiUrl}/admin`;

  constructor(private http: HttpClient) {}

  // ---------- Product CRUD ----------
  getProducts(): Observable<AdminProduct[]> {
    return this.http.get<AdminProduct[]>('http://localhost:8080/api/products');
  }

  createProduct(p: AdminProduct): Observable<AdminProduct> {
    return this.http.post<AdminProduct>(`${this.baseUrl}/products`, p);
  }

  updateProduct(p: AdminProduct): Observable<AdminProduct> {
    return this.http.put<AdminProduct>(`${this.baseUrl}/products/${p.id}`, p);
  }

  deleteProduct(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/products/${id}`);
  }

  // ---------- Order Management ----------
  getOrders(): Observable<AdminOrder[]> {
    return this.http.get<AdminOrder[]>(`${this.baseUrl}/orders`).pipe(
      catchError((error) => {
        console.error('Error fetching admin orders:', error);
        return throwError(
          () => new Error('Failed to fetch orders. Please try again.')
        );
      })
    );
  }

  // ---------- User Management ----------
  getUsers(role?: string): Observable<AdminUser[]> {
    let url = `${this.baseUrl}/users`;

    // Eğer rol belirtilmişse, query parameter ekle
    if (role) {
      url += `?role=${role}`;
    }

    return this.http.get<any[]>(url).pipe(
      // Gelen verideki active alanını isBanned alanına dönüştür
      map((users) =>
        users.map((user) => ({
          ...user,
          isBanned: !user.active, // active=false ise isBanned=true
        }))
      ),
      catchError((error) => {
        console.error('Error fetching users:', error);
        return throwError(
          () => new Error('Kullanıcılar yüklenirken bir hata oluştu.')
        );
      })
    );
  }

  banUser(id: number): Observable<AdminUser> {
    return this.http.put<any>(`${this.baseUrl}/users/${id}/ban`, {}).pipe(
      map((user) => ({
        ...user,
        isBanned: !user.active, // active=false ise isBanned=true
      })),
      catchError((error) => {
        console.error('Ban user error:', error);
        return throwError(
          () =>
            new Error(error.error || 'Kullanıcı banlanırken bir hata oluştu.')
        );
      })
    );
  }

  unbanUser(id: number): Observable<AdminUser> {
    return this.http.put<any>(`${this.baseUrl}/users/${id}/unban`, {}).pipe(
      map((user) => ({
        ...user,
        isBanned: !user.active, // active=false ise isBanned=true
      })),
      catchError((error) => {
        console.error('Unban user error:', error);
        return throwError(
          () =>
            new Error(
              error.error || 'Kullanıcı banı kaldırılırken bir hata oluştu.'
            )
        );
      })
    );
  }

  // ---------- Seller Requests ----------
  /** Bekleyen satıcı taleplerini çeker */
  getSellerRequests(): Observable<AdminSellerRequest[]> {
    // GET http://localhost:8080/api/admin/seller-requests
    return this.http.get<AdminSellerRequest[]>(
      `${this.baseUrl}/seller-requests`
    );
  }

  /** Satıcı talebini onaylar */
  // approveSeller(userId: number): Observable<void> {
  //   return this.http.post<void>(
  //     `${this.apiUrl}/users/seller-requests/${userId}/approve-seller`,
  //     {}
  //   );
  // }

  approveSellerRequest(userId: number): Observable<void> {
    // POST http://localhost:8080/api/admin/seller-requests/{userId}/approve
    return this.http.post<void>(
      `${this.baseUrl}/seller-requests/${userId}/approve`,
      {}
    );
  }
}
