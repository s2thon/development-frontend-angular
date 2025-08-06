import { Component, OnInit } from '@angular/core';
import { StripeService } from '../../services/stripe.service';
import { OrderService } from '../../services/order.service';
import { CartService } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Router } from '@angular/router';
import { ToastService } from '../../services/toast.service';

import {
  loadStripe,
  Stripe,
  StripeCardElement,
  StripeCardElementChangeEvent,
} from '@stripe/stripe-js';
import { StripeElements } from '@stripe/stripe-js';
import { firstValueFrom } from 'rxjs';
import { OrderRequest } from '../../models/order-request.model';

@Component({
  selector: 'app-checkout',
  templateUrl: './checkout.component.html',
  styleUrls: ['./checkout.component.scss'],
  standalone: false,
})
export class CheckoutComponent implements OnInit {
  stripe!: Stripe | null;
  elements: StripeElements | null = null;
  card!: StripeCardElement;
  isLoading = false;
  error: string | null = null;

  amount = 150; // dolar değil TL gibi, backend 150.00 almalı
  constructor(
    private stripeService: StripeService,
    private orderService: OrderService,
    private cartService: CartService,
    private authService: AuthService,
    private http: HttpClient,
    private toastService: ToastService,
    private router: Router
  ) {}

  async ngOnInit() {
    try {
      console.log('Checkout başlatılıyor...');

      // Token kontrolü
      if (!this.authService.isLoggedIn()) {
        console.error('Token bulunamadı, login sayfasına yönlendiriliyor');
        this.router.navigate(['/login'], {
          queryParams: { returnUrl: '/checkout' },
        });
        return;
      }

      // Stripe yükleme ve diğer işlemler...
      this.stripe = await this.stripeService.getStripe();
      if (!this.stripe) {
        this.error = 'Ödeme sistemi yüklenemedi';
        return;
      }

      this.elements = this.stripe.elements();
      this.card = this.elements.create('card');

      // Card elementini sayfaya yerleştir
      setTimeout(() => {
        const cardElement = document.getElementById('card-element');
        if (cardElement) {
          this.card.mount('#card-element');
          this.card.on('change', (event: any) => {
            this.error = event.error?.message ?? null;
          });
        } else {
          this.error = 'Card element bulunamadı';
        }
      }, 100);
    } catch (err: any) {
      console.error('Checkout init error:', err);
      this.error = err.message || 'Sayfa yüklenirken bir hata oluştu';
    }
  }

  async pay() {
    this.isLoading = true;
    this.error = null;

    try {
      console.log('Ödeme işlemi başlatılıyor...');

      // Token'dan direkt userId çıkarmanın daha güvenilir yolu
      const token = localStorage.getItem('auth_token');
      let userId: number | null = null;

      if (token) {
        try {
          const parts = token.split('.');
          const payload = JSON.parse(atob(parts[1]));
          console.log('Raw token payload:', payload);

          userId = payload.userId ? Number(payload.userId) : null;
          console.log('Extracted userId from token:', userId);
        } catch (e) {
          console.error('Token decode error:', e);
        }
      }

      // Eğer token'dan userId çıkarılamazsa, authService'den deneyin
      if (!userId) {
        userId = this.authService.getUserId();
        console.log('UserId from authService:', userId);
      }

      // Eğer hala userId alınamadıysa hata ver
      if (!userId) {
        this.error =
          'Kullanıcı bilgileri bulunamadı. Lütfen çıkış yapıp tekrar giriş yapın.';
        this.isLoading = false;
        return;
      }

      // Stripe müşteri ID'sini token'dan al
      let customerId = null;
      if (token) {
        try {
          const parts = token.split('.');
          const payload = JSON.parse(atob(parts[1]));
          customerId = payload.stripeCustomerId;
          console.log('Token içinden Stripe Customer ID:', customerId);
        } catch (e) {
          console.error('Token decode error:', e);
        }
      }

      // Eğer customerId yoksa authService'den al
      if (!customerId) {
        customerId = this.authService.getStripeCustomerIdFromToken();
        console.log('AuthService üzerinden Stripe Customer ID:', customerId);
      }

      // Stripe customer ID yoksa oluştur
      if (!customerId) {
        try {
          // Auth token'dan email adresini al
          let userEmail = null;
          if (token) {
            try {
              const parts = token.split('.');
              const payload = JSON.parse(atob(parts[1]));
              userEmail = payload.sub; // JWT standardında email genelde sub claim'inde olur
            } catch (e) {
              console.error('Token email decode error:', e);
            }
          }

          if (!userEmail) {
            userEmail = this.authService.getEmailFromToken();
          }

          if (!userEmail) {
            this.error = 'Kullanıcı email bilgisi bulunamadı';
            this.isLoading = false;
            return;
          }

          console.log('Stripe Customer oluşturuluyor, email:', userEmail);
          customerId = await firstValueFrom(
            this.stripeService.createCustomer(userEmail)
          );

          console.log('Yeni oluşturulan Stripe Customer ID:', customerId);
        } catch (err: any) {
          this.error =
            'Stripe müşteri oluşturma hatası: ' + (err.message || err);
          this.isLoading = false;
          return;
        }
      }

      console.log('Stripe PaymentIntent oluşturuluyor...');
      // 1. Stripe üzerinden payment intent oluştur
      const amountInCents = Math.round(this.cartService.getTotal() * 100);
      const clientSecret = await firstValueFrom(
        this.stripeService.createPaymentIntent(amountInCents, 'usd', customerId)
      );

      console.log('Kart onayı yapılıyor...');
      // 2. Kart ile ödemeyi onayla
      if (!this.stripe) {
        this.error = 'Stripe yüklenemedi';
        return;
      }

      const result = await this.stripe.confirmCardPayment(clientSecret, {
        payment_method: { card: this.card! },
      });

      if (result.error) {
        console.error('Kart onayı hatası:', result.error);
        this.error =
          result.error.message || 'Ödeme işlemi sırasında bir hata oluştu';
        return;
      }

      console.log('Ödeme kaydı oluşturuluyor...');
      // 3. Backend'e ödeme kaydı oluştur
      const paymentData = {
        userId: userId,
        amount: this.cartService.getTotal(),
        currency: 'TRY',
        paymentMethod: 'STRIPE',
        status: result.paymentIntent?.status || 'COMPLETED',
        stripePaymentIntentId: result.paymentIntent?.id,
      };

      console.log('Payment data:', paymentData);
      const payment = await firstValueFrom(
        this.http.post<any>(`${environment.apiUrl}/payments`, paymentData)
      );

      console.log('Sipariş oluşturuluyor...');
      // 4. Sipariş oluştur
      const orderItems = this.cartService.getCartItems().map((item) => ({
        productId: item.product.id,
        quantity: item.quantity,
        orderedProductPrice: item.product.price,
      }));

      const orderRequest = {
        userId: userId,
        paymentId: payment.id,
        items: orderItems,
      };

      console.log('Order request:', orderRequest);
      // Doğru endpoint kullan
      await firstValueFrom(
        this.http.post(
          `${environment.apiUrl}/orders/create-after-checkout`,
          orderRequest
        )
      );

      // Başarılı
      console.log('İşlem başarılı, sepet temizleniyor...');
      this.cartService.clearCart();

      // Toast mesajı göster
      this.toastService.showToast('Siparişiniz başarıyla oluşturuldu!');

      // Başarı durumunda doğru sayfaya yönlendir
      console.log('Sipariş geçmişine yönlendiriliyor...');
      setTimeout(() => {
        //this.router.navigate(['/order-history']);
        this.router.navigate(['/account']);
      }, 1000); // Küçük bir gecikme ile yönlendir
    } catch (err: any) {
      console.error('Checkout error:', err);
      this.error = err.message || 'Ödeme sırasında bir hata oluştu';
      this.toastService.showToast('Ödeme işleminde hata: ' + this.error);
    } finally {
      this.isLoading = false;
    }
  }

  // Add this method to your component
  testToken() {
    const token = localStorage.getItem('auth_token');
    if (!token) {
      console.log('Token bulunamadı');
      return;
    }

    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        console.log('Geçersiz JWT formatı');
        return;
      }

      const header = JSON.parse(atob(parts[0]));
      const payload = JSON.parse(atob(parts[1]));

      console.log('Token Header:', header);
      console.log('Token Payload:', payload);
      console.log('userId:', payload.userId);
      console.log('sub (email):', payload.sub);
      console.log('stripeCustomerId:', payload.stripeCustomerId);
      console.log('exp:', new Date(payload.exp * 1000).toLocaleString());
      console.log('active:', payload.active);
    } catch (e) {
      console.error('Token decode error:', e);
    }
  }
}
