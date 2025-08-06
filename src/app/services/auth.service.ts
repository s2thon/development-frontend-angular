// src/app/services/auth.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { jwtDecode } from 'jwt-decode';
import { Router } from '@angular/router';
import { environment } from '../../environments/environment';

interface JWTPayload {
  sub?: string;
  roles?: string[];
  authorities?: string[];
  scope?: string[] | string; // String veya string dizisi olarak scope eklendi
  exp?: number;
  id?: number;
  userId?: number;
  stripeCustomerId?: string;
  stripe_customer_id?: string;
  active?: boolean;
}

interface LoginRequest {
  email: string;
  password: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly TOKEN_KEY = 'auth_token';
  private baseUrl = `${environment.apiUrl}/auth`;

  constructor(private http: HttpClient, private router: Router) {}

  register(
    email: string,
    password: string,
    firstName: string,
    lastName: string,
    sellerRequested: boolean
  ): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/register`, {
      email,
      password,
      firstName,
      lastName,
      sellerRequested,
    });
  }

  // Yeni login metodu - LoginRequest parametresi alan versiyonu
  login(loginRequest: LoginRequest): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/login`, loginRequest).pipe(
      tap((response) => {
        if (response.token) {
          this.saveToken(response.token);

          // Token'dan kullanıcı bilgisini çıkar
          const payload = this.decodeToken(response.token);

          // Kullanıcı bilgilerini localStorage'a kaydet
          const userData = {
            id: payload.id || payload.userId,
            email: payload.sub,
            roles: this.getUserRoles(),
          };

          localStorage.setItem('user', JSON.stringify(userData));

          console.log('Token saved:', this.getToken());
          console.log('User data saved:', userData);
          console.log('Decoded payload:', payload);
          console.log('Roles after login:', this.getUserRoles());
        }
      })
    );
  }

  private decodeToken(token: string): JWTPayload {
    try {
      return jwtDecode<JWTPayload>(token);
    } catch (e) {
      console.error('Token decode hatası:', e);
      return {};
    }
  }

  // saveToken metodu -> setToken ismiyle alias ekleme
  saveToken(token: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
  }

  // setToken metodu (alias olarak)
  setToken(token: string): void {
    this.saveToken(token); // saveToken metoduna yönlendir
  }

  // Token kontrolü için
  getToken(): string | null {
    return localStorage.getItem('auth_token');
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    this.router.navigate(['/login']);
  }

  // isLoggedIn metodunu güçlendirelim
  isLoggedIn(): boolean {
    // Doğrudan token değerini kontrol edelim ve log yazalım
    const token = this.getToken();
    const loggedIn = !!token;
    console.log('isLoggedIn çağrıldı, sonuç:', loggedIn);
    return loggedIn;
  }

  getEmailFromToken(): string | null {
    const token = this.getToken();
    if (!token) return null;
    const payload = this.decodeToken(token);
    return payload.sub ?? null;
  }

  // Kullanıcı rollerini getirme (daha anlaşılır)
  getUserRoles(): string[] {
    const token = localStorage.getItem('auth_token');
    if (!token) return [];

    try {
      // Token içinden rol bilgisini çıkar - jwtHelper yerine kendi decodeToken metodunu kullan
      const decoded = this.decodeToken(token);
      // "roles" veya "authorities" veya "scope" gibi alanlarda olabilir
      const roles = decoded.roles || decoded.authorities || decoded.scope || [];

      // Eğer string olarak geldiyse parçala
      if (typeof roles === 'string') {
        return roles.split(',').map((r) => r.trim());
      }

      return Array.isArray(roles) ? roles : [];
    } catch (err) {
      console.error('Token çözümlenirken hata:', err);
      return [];
    }
  }

  // Role kontrolü için
  hasRole(roleName: string): boolean {
    // Kullanıcı token'dan rol bilgisini al
    const roles = this.getUserRoles();
    console.log('Kullanıcı rolleri:', roles);
    console.log('Aranan rol:', roleName);

    if (!roles || roles.length === 0) return false;

    // Rol kontrolü yaparken case-insensitive ve daha geniş eşleşme yapalım
    const roleToCheck = roleName.toUpperCase();
    return roles.some((role) => {
      const normalizedRole = role.toUpperCase();
      return (
        normalizedRole === roleToCheck ||
        normalizedRole === `ROLE_${roleToCheck}` ||
        normalizedRole.includes(roleToCheck)
      );
    });
  }

  // Token payloadını doğrudan almak için yardımcı metot
  getTokenPayload(): JWTPayload | null {
    const token = this.getToken();
    if (!token) return null;
    try {
      return this.decodeToken(token);
    } catch (e) {
      return null;
    }
  }

  getUserId(): number | null {
    // Token'dan doğrudan ID'yi almaya çalış
    const token = this.getToken();
    if (!token) return null;

    try {
      const payload = this.decodeToken(token);
      // JWT'nin içindeki id veya userId alanını kontrol et
      const userId = payload.id || payload.userId;

      if (userId) {
        console.log('Token içinden kullanıcı ID bulundu:', userId);
        return Number(userId);
      }

      // Eğer token'da ID yoksa localStorage'dan al
      const user = this.getUser();
      if (user && user.id) {
        console.log("LocalStorage'dan kullanıcı ID bulundu:", user.id);
        return Number(user.id);
      }

      console.warn('Kullanıcı ID bulunamadı');
      return null;
    } catch (err) {
      console.error('Kullanıcı ID çıkarılırken hata:', err);
      return null;
    }
  }

  getStripeCustomerIdFromToken(): string | null {
    const token = this.getToken();
    if (!token) return null;
    const payload = this.decodeToken(token);
    return payload.stripeCustomerId ?? payload.stripe_customer_id ?? null;
  }

  isUserActive(): boolean {
    const token = this.getToken();
    if (!token) return false;

    try {
      // Token'dan kullanıcı bilgilerini çöz
      const payload = this.decodeToken(token);
      // active bilgisi token içinde yoksa true varsayalım (geriye dönük uyumluluk için)
      return payload.active !== false;
    } catch (e) {
      return false;
    }
  }

  // Token'ın süresini kontrol et
  isTokenExpired(): boolean {
    const token = this.getToken();
    if (!token) return true;

    try {
      const decoded = this.decodeToken(token);
      if (!decoded.exp) return false;

      // Token süresini kontrol et (saniye cinsinden)
      const expiryDate = new Date(decoded.exp * 1000);
      const isExpired = expiryDate < new Date();

      if (isExpired) {
        console.warn('Token has expired:', expiryDate);
      }

      return isExpired;
    } catch (e) {
      console.error('Token expiry check error:', e);
      return true;
    }
  }

  private getUser(): any {
    const userStr = localStorage.getItem('user');
    if (!userStr) return null;

    try {
      return JSON.parse(userStr);
    } catch (e) {
      console.error('Invalid user data in localStorage:', e);
      return null;
    }
  }
}
