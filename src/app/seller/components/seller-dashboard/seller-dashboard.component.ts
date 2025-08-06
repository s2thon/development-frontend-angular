// src/app/seller/components/seller-dashboard/seller-dashboard.component.ts
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { SellerService } from '../../services/seller.service';
import { AuthService } from '../../../services/auth.service';
import { DashboardData } from '../../models/dashboard.model';

@Component({
  selector: 'app-seller-dashboard',
  templateUrl: './seller-dashboard.component.html',
  styleUrls: ['./seller-dashboard.component.scss'],
  standalone: false
})
export class SellerDashboardComponent implements OnInit {
  sellerName = '';
  stats = {
    totalProducts: 0,
    pendingOrders: 0,
    monthlyRevenue: 0
  };
  loading = true;
  error: string | null = null;

  constructor(
    private sellerService: SellerService, 
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Kullanıcının seller rolüne sahip olup olmadığını kontrol et
    if (!this.authService.isLoggedIn() || !this.authService.hasRole('SELLER')) {
      console.error('Kullanıcı giriş yapmamış veya SELLER rolüne sahip değil');
      this.error = 'Bu sayfaya erişmek için satıcı hesabı ile giriş yapmalısınız';
      this.loading = false;
      return;
    }
    
    this.loadDashboardData();
  }

  loadDashboardData() {
    this.loading = true;
    this.error = null;
    
    console.log('Loading seller dashboard...');
    this.sellerService.getDashboard().subscribe({
      next: (data) => {
        console.log('Dashboard data received:', data);
        
        // Verileri doğru şekilde işle
        this.sellerName = data.sellerName || 'Seller';
        this.stats = {
          totalProducts: this.parseNumber(data.totalProducts),
          pendingOrders: this.parseNumber(data.pendingOrders),
          monthlyRevenue: this.parseNumber(data.monthlyRevenue)
        };
        
        console.log('Processed dashboard stats:', this.stats);
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading dashboard data:', err);
        this.error = err.message || 'Dashboard verilerini yüklerken bir hata oluştu';
        this.loading = false;
        
        // Oturum hatası varsa login sayfasına yönlendir
        if (err.message && (
          err.message.includes('Oturumunuz sona erdi') || 
          err.message.includes('tekrar giriş') ||
          err.status === 401
        )) {
          setTimeout(() => {
            this.authService.logout();
            this.router.navigate(['/login'], { 
              queryParams: { returnUrl: '/seller/dashboard' }
            });
          }, 2000);
        }
      }
    });
  }
  
  // Sayısal değerleri güvenli bir şekilde işleme
  private parseNumber(value: any): number {
    if (value === null || value === undefined) return 0;
    
    // String ise sayıya dönüştür
    if (typeof value === 'string') {
      return Number(value) || 0;
    }
    
    // Zaten sayı ise doğrudan kullan
    return typeof value === 'number' ? value : 0;
  }
  
  // Yeniden yükleme fonksiyonu
  reloadDashboard() {
    this.loadDashboardData();
  }
  
  // Login sayfasına yönlendir
  goToLogin() {
    this.authService.logout();
    this.router.navigate(['/login'], { 
      queryParams: { returnUrl: '/seller/dashboard' }
    });
  }
}
