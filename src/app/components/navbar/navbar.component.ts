// src/app/components/navbar/navbar.component.ts

import { Component, OnInit } from '@angular/core';
import { Router }               from '@angular/router';
import { AuthService }          from '../../services/auth.service';
import { CartService }          from '../../services/cart.service';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss'],
  standalone: false
})
export class NavbarComponent implements OnInit {
  cartItemCount = 0;
  bounce        = false;

  constructor(
    public  auth: AuthService,
    private router: Router,
    private cartService: CartService
  ) {}

  ngOnInit(): void {
    this.cartService.cartCount$.subscribe(count => {
      this.cartItemCount = count;
      this.triggerBounce();
    });

    // Debug: Kullanıcı bilgilerini kontrol et
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        console.log('Current user:', user);
        console.log('User roles:', user.roles);
        console.log('Has admin role:', this.hasAdmin());
        console.log('Has seller role:', this.hasSeller());
      } catch (e) {
        console.error('Failed to parse user data:', e);
      }
    } else {
      console.log('No user data in localStorage');
    }

    // Debug bilgileri
    console.log('Kullanıcı oturum durumu:', this.isLoggedIn());
    console.log('Admin rolü var mı?', this.hasAdmin());
    console.log('Seller rolü var mı?', this.hasSeller());
    
    // Token'dan bilgileri çıkaralım
    const token = localStorage.getItem('auth_token');
    if (token) {
      try {
        const decoded = JSON.parse(atob(token.split('.')[1]));
        console.log('Token içeriği:', decoded);
      } catch (e) {
        console.error('Token parse error:', e);
      }
    }
  }

  /** Kullanıcının giriş yapıp yapmadığını kontrol eder */
  isLoggedIn(): boolean {
    return this.auth.isLoggedIn();
  }

  /** Admin rolü var mı? */
  hasAdmin(): boolean {
    const hasAdminRole = this.auth.hasRole('ADMIN');
    console.log('hasAdmin check:', hasAdminRole);
    return hasAdminRole;
  }

  /** Seller rolü var mı? */
  hasSeller(): boolean {
    const hasSellerRole = this.auth.hasRole('SELLER');
    console.log('hasSeller check:', hasSellerRole);
    return hasSellerRole;
  }

  /** Sepet simgesine kısa animasyon */
  private triggerBounce(): void {
    this.bounce = true;
    setTimeout(() => this.bounce = false, 600);
  }

  /** Çıkış yap ve login sayfasına yönlendir */
  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}