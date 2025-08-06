// src/app/core/interceptors/auth.interceptor.ts
import { Injectable } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor,
  HttpErrorResponse
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private auth: AuthService, private router: Router) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    // Token varsa her isteğe otomatik olarak ekle
    const token = this.auth.getToken();
    
    if (token) {
      console.log(`Adding auth token to request: ${request.url}`);
      request = request.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      });
    }

    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        // Log hatayı
        console.error(`Auth error (${error.status}):`, error);
        
        // 403 hatası için logout YAPMA, sadece log tut
        if (error.status === 401) {
          // Login ve register sayfalarında çalışması için durum kontrolü
          if (!request.url.includes('/login') && !request.url.includes('/register')) {
            console.log('401 hatası: Oturum sonlandırılıyor');
            // 401 için otomatik logout 
            this.auth.logout();
            this.router.navigate(['/login']);
          }
        } 
        
        return throwError(() => error);
      })
    );
  }
}
