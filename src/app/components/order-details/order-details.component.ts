import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { OrderService, OrderDetails, OrderItemDetails } from '../../services/order.service';
import { RefundService } from '../../services/refund.service';
import { ToastService } from '../../services/toast.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-order-details',
  templateUrl: './order-details.component.html',
  styleUrls: ['./order-details.component.scss'],
  standalone: false
})
export class OrderDetailsComponent implements OnInit {
  orderId!: number;
  order: OrderDetails | null = null;
  loading = false;
  error = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private orderService: OrderService,
    private refundService: RefundService,
    private toastService: ToastService
  ) { }

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.orderId = Number(id);
        this.loadOrderDetails();
      } else {
        this.error = 'Sipariş ID bulunamadı';
      }
    });
  }

  loadOrderDetails(): void {
    this.loading = true;
    this.orderService.getOrderDetails(this.orderId).subscribe({
      next: (orderData: OrderDetails) => {
        this.order = orderData;
        this.loading = false;
      },
      error: (err) => {
        console.error('Sipariş detayları yüklenirken hata:', err);
        this.error = 'Sipariş detayları yüklenemedi';
        this.loading = false;
      }
    });
  }

  // Ürün için iade talebi oluşturma fonksiyonu
  requestRefund(orderItemId: number): void {
    this.router.navigate(['/refund', this.orderId, orderItemId]);
  }

  // Ürünün iade talep edilebilir olup olmadığını kontrol etme
  canRequestRefund(item: OrderItemDetails): boolean {
    if (!item) return false;
    
    return item.refundStatus !== 'REQUESTED' && 
           item.refundStatus !== 'APPROVED' && 
           item.refundStatus !== 'COMPLETED';
  }

  // Sipariş durumunu formatla
  formatStatus(status: string): string {
    if (!status) return 'Bilinmeyen Durum';
    
    const statusMap: Record<string, string> = {
      'PENDING': 'Beklemede',
      'PENDING_APPROVAL': 'Onay Bekliyor',
      'APPROVED': 'Onaylandı',
      'SHIPPED': 'Kargoya Verildi',
      'DELIVERED': 'Teslim Edildi',
      'CANCELLED': 'İptal Edildi',
      'REFUNDED': 'İade Edildi',
      'PARTIALLY_REFUNDED': 'Kısmen İade Edildi'
    };
    
    return statusMap[status] || status;
  }

  // Sipariş durumuna göre CSS sınıfı belirle
  getStatusClass(status: string): string {
    if (!status) return '';
    
    switch (status) {
      case 'PENDING':
      case 'PENDING_APPROVAL':
        return 'pending';
      case 'APPROVED':
        return 'approved';
      case 'SHIPPED':
      case 'DELIVERED':
        return 'shipped';
      case 'CANCELLED':
        return 'cancelled';
      case 'REFUNDED':
      case 'PARTIALLY_REFUNDED':
        return 'refunded';
      default:
        return '';
    }
  }
  
  // Event handling için güvenli tip kontrolü ekleyin
  handleImageError(event: Event): void {
    const target = event.target as HTMLImageElement;
    if (target) {
      // Base64 kodlanmış temel bir görsel (gri placeholder)
      target.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAMAAAD04JH5AAAAMFBMVEXFxcX////CwsLGxsb7+/vT09PJycn19fXq6urb29ve3t7w8PDOzs7n5+f5+fnt7e30nlkBAAAFHUlEQVR4nO2dC5qqMAyFMTzl/W/3fq+oKAjtKatp4PxbwJKSNkCTtncgiGVZzmc7WfbzYGUlmyzyC6Ds+OEFVGVd+3z/9v22vvzfr1AOc2zz92+r/Vn3bVoE5UCc1/XBUXm39RYg3ki8Qjfe6i9A4HwLCmDN1argP+G+undw1P3WGsOcA8XGE6uCU88pwKl//eJMKvgBII9jDhTGx3cA2YLTx5gw8QzAJowPmJDwAECWip/5GXK1YAp4Iw//JTJRQMwgJqxC7SDWPTCO6n4dBI1UdBSIDx6BEGsmY/8A2QTlgLkGQhYhpF2E5b/Et8nyDpD4vtb/SgYAtgKLwBJAzOYJVm6uDtNmvpl0mwu1wjJ8c7LLCrQ7hy5gRcYJvEeb4wKbE2wFliHrALkN7u7uiaJD8QAwDDHBKgLM0dDvpOTGFAcAgx5YvfdQ3MU6gREJVpUQJRR1AMsQ4WDDQ4CCTzEGyMuZpwABUUMGQENQPYDmJ6YAHbS20M9f+5uAAiCLZnX9BzrR9lYA2NitHUCnLe4AAA1X9gF8R7zle4lJ2/4TLK5/kPKXW5iLEPpw5T3foczhz5gHsMrDeIRdbVOZRVs/hzBfSF2CZ3WN7h4Be9n+BGXm+ks8T/8JF3vVezxK2JZv41R+AR4XeRdYP4EQIPRuCCFAeh8MSbJhkdPIj7LnAHIT9NdAHPnLAe4K8SugHOcTAKmKlX9CorRmTZYMQNo/gSIqKdoGAPkUcTdOiaYpgm7ywzYAUQh8DBDGD7CuDwA5YYNs8GMA8iDDk0MdPwBSFZksQnSJBToEEJ9JvgBYB3wMwHa0SAYKkaJ8BEBbWdEKiLkKAHR6YGZVmAQ/BzhZVTwARkFHACCLURkLQGBL5wAg/9aOUwAGzDkA6vxDo1qwQQD5IdA5gA6hgANAsQUvmZQ6BwClHOL6A6pLUokywEZMr6kMQBC4Tc/odCKotDQXAIS/Ox+okCknlAEy7H4LABoi2BxAvgTkdPskHgMEtfnKGjYeAJgLAHKPIkpazgGoWwP1AGr9+Dvz4QBAuQTyGIB43HwOQL8If1XOwAPASp8AgEYGVAfA9CIErA5ABeBSToaKQEYDwKw8ngFQyaCOcWKIQUKzAOKjZfLAJ7jAcQLEA7CuFXJ5EDCnAFAIUf9VbwE4DIBEFYMbgBkAHIUQJwEQHCwvAOZKCIGKQXoXEGkQwI4wAgDxExtlZwAwDAEAGgMgzIOQEQA6xUhQDEAXwRVrKGCMUAg6AEAjaBeAqHkAWARLBCGBKIDc2ggHaEYYgKwQ0QhC1cKXwBdNADCG0EvhUQCJFLsCQKmTJQAGUlcAPEGMIFwB8BCimAfwCAA2Z5QRBCuF8ts32UJdl8KDGSKVnhIAJG0wnQgCmDtbWAJbJQKobQW0B3nLAQGAGASV11bOwESXKwAgmKZd/X/StmG16AOQn1XEllOW3oUEzlFOATQL4EUAslU0HL+xnAbw5JXCF8CVgpVyaAWQH8oVAshkEOr9eE7RCycAtQJA/dKEdPCTJdQBKP9M4nxIaAMQIGXCHEB+KVsQgE3jAcAsACg/tThIQtMAgK4U3j0XygAiSx6xXdJIqy1YAbQhDrACQIsA1AFP8Vz5116L6vWpc8CIAarRiwDU/3awyOcJAUCj3mnTffO3o3O/nzwBQPaUgTc8D6BVgJ8MNwD8+31JwX5ZUv0XQvnrTazy+ctkOxSSbf8KwIFs/12AfwGSWqbO/7JWbwAAAABJRU5ErkJggg==';
      target.onerror = null; // İkinci bir hata döngüsünü önle
    }
  }
}