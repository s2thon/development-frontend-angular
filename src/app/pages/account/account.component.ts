import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { OrderService } from '../../services/order.service';
import { CartService } from '../../services/cart.service';
import { PaymentApiService } from '../../services/payment-api.service';
import { RefundService } from '../../services/refund.service';
import { Refund } from '../../models/refund.model';
import { PaymentMethod } from '../../models/payment.model'; // Yeni eklenen import

@Component({
  selector: 'app-account',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './account.component.html',
  styleUrls: ['./account.component.scss']
})
export class AccountComponent implements OnInit {
  email: string = '';
  roles: string[] = [];
  orders: any[] = [];
  myOrders: any = [];

  stripeCustomerId = '';
  paymentMethods: PaymentMethod[] = [];
  loadingMethods = false;

  refunds: Refund[] = [];
  loadingRefunds = false;

  constructor(
    private authService: AuthService,
    private orderService: OrderService,
    private cartService: CartService,
    private paymentApi: PaymentApiService,
    private refundService: RefundService,
    private router: Router
  ) { }

  ngOnInit(): void {
    // 1) Login değilse login sayfasına
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    // 2) Email & roller
    this.email = this.authService.getEmailFromToken() || '';
    this.roles = this.authService.getUserRoles();

    // 3) Stripe customer ID al ve kayıtlı kartları getir
    const customerId = this.authService.getStripeCustomerIdFromToken();
    if (!customerId) {
      alert('Stripe müşteri ID bulunamadı. Lütfen hesabınızdan çıkış yapıp tekrar giriş yapın.');
      return;
    }
    this.stripeCustomerId = customerId;

    this.loadingMethods = true;
    this.paymentApi
      .listPaymentMethods(this.stripeCustomerId)
      .subscribe({
        next: methods => {
          this.paymentMethods = methods.map(method => ({
            ...method,
            type: 'card'  // PM'de eksik olan type alanını ekleyin
          }));
          this.loadingMethods = false;
        },
        error: () => this.loadingMethods = false
      });

    // 4) Siparişleri yükle
    this.loadOrders();

    // 5) Kullanıcıya ait siparişleri yükle
    const userId = this.authService.getUserId();
    if (userId !== null) {
      this.orderService.getUserOrders(userId)
        .subscribe(orders => this.myOrders = orders);
    }

    // 6) İade taleplerini yükle
    this.loadUserRefunds();
  }

  /** Checkout akışını başlatır */
  onCheckout(): void {
    // Eğer müşteri ID yok veya kart yoksa önce kart ekleme sayfasına
    if (!this.stripeCustomerId || this.paymentMethods.length === 0) {
      this.router.navigate(['/payment'], { queryParams: { returnUrl: '/account' } });
    } else {
      // Kart varsa checkout sayfasına geç
      this.router.navigate(['/checkout']);
    }
  }

  private loadOrders(): void {
    this.orderService.getAllOrders().subscribe({
      next: all => this.orders = all.filter(o => o.userEmail === this.email),
      error: err => console.error(err)
    });
  }

  loadUserRefunds(): void {
    this.loadingRefunds = true;
    this.refundService.getUserRefunds().subscribe({
      next: (refunds) => {
        this.refunds = refunds;
        this.loadingRefunds = false;
      },
      error: (err) => {
        console.error('İade talepleri yüklenirken bir hata oluştu:', err);
        this.loadingRefunds = false;
      }
    });
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  hasAdmin(): boolean { return this.authService.hasRole('ADMIN'); }
  hasSeller(): boolean { return this.authService.hasRole('SELLER'); }
  gotoPanel(): void {
    if (this.hasAdmin()) {
      this.router.navigate(['/admin/dashboard']);
    } else if (this.hasSeller()) {
      this.router.navigate(['/seller/dashboard']);
    }
  }

  onAddCard(): void {
    this.router.navigate(['/payment/save-card'], { 
      queryParams: { returnUrl: '/account' } 
    });
  }

  /**
   * Returns appropriate icon class based on card brand
   */
  getCardIcon(brand: string): string {
    switch (brand.toLowerCase()) {
      case 'visa':
        return 'fab fa-cc-visa';
      case 'mastercard':
        return 'fab fa-cc-mastercard';
      case 'amex':
      case 'american express':
        return 'fab fa-cc-amex';
      case 'discover':
        return 'fab fa-cc-discover';
      case 'jcb':
        return 'fab fa-cc-jcb';
      case 'diners':
      case 'diners club':
        return 'fab fa-cc-diners-club';
      default:
        return 'far fa-credit-card';
    }
  }

  /**
   * Returns appropriate status class based on order status
   */
  getStatusClass(status: string): string {
    if (!status) return 'pending';
    
    const normalized = status.toUpperCase();
    
    if (normalized === 'PENDING' || normalized === 'PENDING_APPROVAL') 
      return 'pending';
    if (normalized === 'APPROVED') 
      return 'approved';
    if (normalized === 'SHIPPED') 
      return 'shipped';
    if (normalized === 'DELIVERED') 
      return 'delivered';
    if (normalized === 'CANCELLED') 
      return 'cancelled';
    if (normalized === 'REFUNDED' || normalized === 'PARTIALLY_REFUNDED') 
      return 'refunded';
      
    return 'pending';  // varsayılan
  }

  // İade talebi bulunan siparişleri kontrol etme metodu
  hasRefundRequest(orderId: number): boolean {
    // Varsa bu sipariş için açılmış iade talepleri var mı kontrol et
    return this.refunds.some(refund => refund.orderId === orderId);
  }
}
