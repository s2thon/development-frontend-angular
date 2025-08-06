import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot } from '@angular/router';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {

  constructor(private authService: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    // Kullanıcı giriş yapmış mı?
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: state.url }});
      return false;
    }
    
    // Kullanıcı aktif mi (banlı değil mi)?
    if (!this.authService.isUserActive()) {
      this.authService.logout(); // Token'ı sil
      this.router.navigate(['/login'], { queryParams: { banned: true }});
      return false;
    }
    
    // Rota için rol gereksinimi var mı?
    const requiredRole = route.data['role'] as string;
    if (requiredRole && !this.authService.hasRole(requiredRole)) {
      this.router.navigate(['/']); // Ana sayfaya yönlendir
      return false;
    }
    
    return true;
  }
}
