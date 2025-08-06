import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Refund, RefundRequest } from '../models/refund.model';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class RefundService {
  private apiUrl = `${environment.apiUrl}/refunds`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  // Müşteri tarafından iade talebi oluşturma
  requestRefund(request: RefundRequest): Observable<Refund> {
    return this.http.post<Refund>(`${this.apiUrl}/request`, request);
  }

  // Kullanıcının kendi iade taleplerini görme
  getUserRefunds(): Observable<Refund[]> {
    const userId = this.authService.getUserId();
    return this.http.get<Refund[]>(`${this.apiUrl}/user/${userId}`);
  }

  // Admin - Tüm iade taleplerini görme
  getAllRefunds(): Observable<Refund[]> {
    return this.http.get<Refund[]>(`${this.apiUrl}`);
  }

  // Admin - Duruma göre iade taleplerini filtreleme
  getRefundsByStatus(status: string): Observable<Refund[]> {
    return this.http.get<Refund[]>(`${this.apiUrl}/status/${status}`);
  }

  // İade talebini onaylama (Admin)
  approveRefund(refundId: number, adminNote?: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/${refundId}/approve`, { adminNote });
  }

  // İade talebini reddetme (Admin)
  rejectRefund(refundId: number, adminNote?: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/${refundId}/reject`, { adminNote });
  }

  // Belirli bir siparişin iade taleplerini görme
  getRefundsByOrder(orderId: number): Observable<Refund[]> {
    return this.http.get<Refund[]>(`${this.apiUrl}/order/${orderId}`);
  }
}