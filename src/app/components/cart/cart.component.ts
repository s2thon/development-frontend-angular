import { Component, OnInit } from '@angular/core';
import { CartService } from '../../services/cart.service';
import { OrderService } from '../../services/order.service';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';
import { Product } from '../../models/product.model';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-cart',
  standalone: false,
  templateUrl: './cart.component.html',
  styleUrls: ['./cart.component.scss']
})
export class CartComponent implements OnInit {
  cartItems: { product: Product, quantity: number }[] = [];
  successMessage: string = '';

  constructor(
    private cartService: CartService,
    private orderService: OrderService,
    private authService: AuthService,
    private router: Router,
    private toastService: ToastService
  ) {}

  ngOnInit(): void {
    this.cartItems = this.cartService.getCartItems();
    this.cartService.cartItems$.subscribe(items => {
      this.cartItems = items;
    });
  }

  getTotal(): number {
    return this.cartItems.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  }

  clearCart(): void {
    this.cartService.clearCart();
    this.successMessage = '';
  }

  removeItem(productId: number): void {
    this.cartService.removeFromCart(productId);
  }

  checkout(): void {
    console.log('Checkout butonuna tıklandı');
    
    // Doğrudan token kontrolü yapalım
    const token = localStorage.getItem('auth_token');
    console.log('Token durumu:', !!token);
    
    if (!token) {
      console.log('Token bulunamadı');
      this.toastService.showToast('Sipariş vermek için giriş yapmalısınız');
      this.router.navigate(['/login'], { 
        queryParams: { returnUrl: '/cart' } 
      });
      return;
    }
    
    // Sepet boş mu kontrol et
    if (this.cartItems.length === 0) {
      this.toastService.showToast('Sepetiniz boş');
      return;
    }
    
    // Doğrudan checkout sayfasına yönlendir
    console.log('Checkout sayfasına yönlendiriliyor');
    this.router.navigate(['/checkout']);
  }
}