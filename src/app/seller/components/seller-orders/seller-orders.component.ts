// src/app/seller/components/seller-orders/seller-orders.component.ts
import { Component, OnInit } from '@angular/core';
import { SellerService } from '../../services/seller.service';
import { SellerOrder, SellerOrderItem } from '../../models/order.model';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

@Component({
  selector: 'app-seller-orders',
  templateUrl: './seller-orders.component.html',
  styleUrls: ['./seller-orders.component.scss'],
  standalone: false
})
export class SellerOrdersComponent implements OnInit {
  orders: SellerOrder[] = [];
  loading = false;
  error = '';

  constructor(
    private sellerService: SellerService,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.fetchOrders();
  }

  fetchOrders(): void {
    this.loading = true;
    this.error = '';
    console.log('Fetching seller orders...');
    
    this.sellerService.getOrders().subscribe({
      next: data => {
        console.log('Raw orders data:', data);
        
        // Durum alanlarını doğru şekilde işle
        const ordersWithoutImages = data.map(order => ({
          ...order,
          orderDate: order.orderDate || new Date().toISOString(),
          // Önce status alanını kontrol et, yoksa orderStatus, yoksa default değer
          status: order.status || order.orderStatus || 'PENDING_APPROVAL'
        }));
        
        console.log('Orders after status mapping:', ordersWithoutImages);
        
        // Ürün detayları ve resimleri için yükle
        this.loadProductImages(ordersWithoutImages);
      },
      error: err => {
        console.error('Error loading orders:', err);
        this.error = `Could not load orders: ${err.status} ${err.statusText || err.message}`;
        this.loading = false;
      }
    });
  }

  // Status değerlerini normalleştirmek için yardımcı metot - gerekirse kullan
  private normalizeOrderStatus(status: string | undefined): string {
    if (!status) return 'PENDING_APPROVAL';
    
    // Trim yapıp büyük harfe çevir
    const normalized = status.trim().toUpperCase();
    
    // Geçerli durumları kontrol et
    if (['PENDING_APPROVAL', 'APPROVED', 'REJECTED'].includes(normalized)) {
      return normalized;
    }
    
    // Kısmi kontrol - örneğin "approved" veya "rejected" içeriyorsa
    if (normalized.includes('APPROVE')) return 'APPROVED';
    if (normalized.includes('REJECT')) return 'REJECTED';
    if (normalized.includes('PENDING')) return 'PENDING_APPROVAL';
    
    // Varsayılan olarak pending_approval dön
    return 'PENDING_APPROVAL';
  }

  // Ürün resimlerini ve detaylarını yükle
  loadProductImages(orders: SellerOrder[]): void {
    // Benzersiz ürün ID'lerini topla
    const productIds = new Set<number>();
    orders.forEach(order => {
      if (order.items) {
        order.items.forEach(item => {
          if (item.productId) {
            productIds.add(item.productId);
          }
        });
      }
    });

    // Ürün ID'leri yoksa doğrudan sonuç döndür
    if (productIds.size === 0) {
      this.orders = orders;
      this.loading = false;
      return;
    }

    // Benzersiz ürün ID'leri için API istekleri oluştur
    const productRequests = Array.from(productIds).map(id => 
      this.http.get<any>(`${environment.apiUrl}/products/${id}`).pipe(
        catchError(() => of(null)) // Hata durumunda null döndür
      )
    );

    // Tüm ürün detaylarını çek
    forkJoin(productRequests).subscribe({
      next: products => {
        // Ürün ID'lerine göre bir map oluştur
        const productMap = new Map();
        products.forEach(product => {
          if (product && product.id) {
            productMap.set(product.id, product);
          }
        });

        // Her sipariş için ürün detaylarını ekle
        this.orders = orders.map(order => ({
          ...order,
          items: order.items?.map(item => {
            const product = productMap.get(item.productId);
            return {
              ...item,
              productName: product?.name || `Product #${item.productId}`,
              // Direkt olarak veritabanından gelen image sütununu kullan
              imageUrl: product?.image || 'assets/images/product-placeholder.jpg'
            };
          }) || []
        }));

        this.loading = false;
        console.log('Orders loaded with product images:', this.orders);
      },
      error: err => {
        console.error('Error loading product images:', err);
        this.orders = orders; // En azından temel sipariş bilgilerini göster
        this.loading = false;
      }
    });
  }

  // Resim yüklenemediğinde placeholder göster
  handleImageError(event: Event): void {
    const target = event.target as HTMLImageElement;
    if (target) {
      target.src = 'assets/images/product-placeholder.jpg';
      // Opsiyonel: Placeholder resmi de hata verirse, base64 encoded küçük bir placeholder kullan
      target.onerror = () => {
        target.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAABGdBTUEAALGPC/xhBQAAACBjSFJNAAB6JgAAgIQAAPoAAACA6AAAdTAAAOpgAAA6mAAAF3CculE8AAAABmJLR0QA/wD/AP+gvaeTAAAAB3RJTUUH5gMPFQwqLR7o0QAABBBJREFUaN7tmU9oXFUUxn/nzIQmTmtFiiC0NqlQMI2LrhQXIm1TXCji1oW4cSOCCzcuFMGFAcGFUBTcuXMhLrpRiwtFKDFVadOmmtiKaRGbUJo/TTOTed/n4s5L3uS9mcy8SZoa6AeXvHvPvfd+95x7zr0zDzJkyJAhQ2t4z9PvJ+W1paSc+KR8Sakhh4ZVugzGAsYLIa/esfHs+X/V9vP0VUQOAZUgzEeXz9V/O5J/4YukeQ8kNX4TnMCPgBHgrqQFa0lpmY8F/gt++g44nTZYqoDfAU8nIZ1m8ACvA28mCeiwKA4C48DjEXMZeBAYA+YaDFBvBLwM9NQdmG50cPl0Qbv2F9S1r6B85OCsoFb1lLsQMNhoAM1+3jz0eGuh/lBRw6OjArhzZKCflU+P8ufdgZZ5xKKj2QCelvTy5olnPm4293cnjnBtKUfp5qIuT5f1w5dnWscBBnxgGii6UesfOsLIIw83zS/OL/DDxYt89fPvqQVoYK7T75vKQT0ioVwhllAxtngyjXcBn/tmbSymqBUmU5AH1yY051R1VYrluHKi6lMrKamk3UiK5bj+VHLKX3A9lbZwXQ20U/kLbm9TDhjXgxvraNDqeCruOHaB/cDppAN/mvmLC5cuMXDgAJ1dXXXB+XwHuVwOSQDoAA4Bp33gBPCx36AWzp84zuJ8ie0dHfT397Fr9+6GeU9PDyMjI8sV1cBx4AsHegS4lVSF3pqaolQqUanc4s7cPNeqVWZnZ2viJCkul4E3HCgEgGPAORdQDb9ZM0srzzAwsJedO3fS19fH9Rs3OPXpKW7Pznpx/IacI7KOAFNpK1Gl8gbdPT00gr1QpVLppfmIeA96myKceNlf/efuagsxcLRWnO9Oj5ee6XMf9+0e2TsWVKFgXYJpvwacAmbTpPLQ0BAzl/9i395h8vm8l666urrcMK6bm5vL4bBYs1ngVFCF3qsXlNRgLWy8C9fyhJTxio8L0nL31Nr+8r70nRiP94cr/9sChODU2FbXufFX1xVQXy8T47cjigcw7kdlfWtBCxISdP7UeC2HOefGUcfm5oQLwGPA60DRFCx5pjJhxaQkXVDSZUnXJP0VDSR9K+mipDOS1nNl7AbGnc3DXsRXgCeAPhwDq2A/cA842M48j7yeC550z28Be1j3a65NwmmhURGsNBcqUTJf/bLuqa/eKnKhI1w+Urvf6gS8JumSpKvO55qko5JGnc9RSe+05cK13xcuW4GvWf8ZwcwOuvEO8Boxz6ftzIPv9cBYZOobPFedDEg6K+nDVquQTLtwbWVGs3NJhhTfkBxo8p3DE5LelDRgu5YVD85JOnlnqfTFf1EkF0xWgWaQpMtIa9i2mZcEfPgPwZYkVSSN3VPiJb3obEe2Tc7tkjP7GE9/DsqQIUOGDOuNfwF+QukXk2IfYAAAACV0RVh0ZGF0ZTpjcmVhdGUAMjAyMi0wMy0xNVQyMToxMjo0MiswMDowMEsHEZUAAAAldEVYdGRhdGU6bW9kaWZ5ADIwMjItMDMtMTVUMjE6MTI6NDIrMDA6MDA6WqkpAAAAGXRFWHRTb2Z0d2FyZQB3d3cuaW5rc2NhcGUub3Jnm+48GgAAAABJRU5ErkJggg==';
        target.onerror = null; // İkinci bir hata döngüsünü önle
      };
    }
  }

  // Onay işlemi sonrası sadece ilgili siparişin durumunu güncelle
  onApprove(order: SellerOrder): void {
    if (confirm(`Are you sure you want to approve order #${order.id}?`)) {
      this.loading = true; // Yükleniyor göster
      
      this.sellerService.approveOrder(order.id).subscribe({
        next: () => {
          console.log(`Order #${order.id} approved successfully`);
          
          // Sadece onaylanan siparişin durumunu güncelle
          const index = this.orders.findIndex(o => o.id === order.id);
          if (index !== -1) {
            this.orders[index].status = 'APPROVED';
          }
          this.loading = false;
        },
        error: err => {
          console.error('Error approving order:', err);
          alert(`Failed to approve order: ${err.message || 'Unknown error'}`);
          this.loading = false;
        }
      });
    }
  }

  // Reddetme işlemi - yetkilendirme hatası ayıklaması ile
  onReject(order: SellerOrder): void {
    // Loading durumunu göster
    this.loading = true;
    console.log(`Rejecting order #${order.id}`);
    
    this.sellerService.rejectOrder(order.id).subscribe({
      next: (response: SellerOrder) => {  // Tip tanımlamasını ekleyin
        console.log('Backend response:', response);
        
        // UI'da siparişin durumunu güncelle
        const index = this.orders.findIndex(o => o.id === order.id);
        if (index !== -1) {
          this.orders[index].status = 'REJECTED';
          console.log('Order status updated to REJECTED');
        } else {
          console.warn(`Order #${order.id} not found in local array`);
        }
          
        this.loading = false;
      },
      error: (err) => {
        console.error('Error rejecting order:', err);
        
        // Özel hata mesajları
        let errorMsg = 'Sipariş reddedilemedi';
        
        if (err.status === 403) {
          errorMsg += ': Yetkiniz bulunmuyor. Lütfen tekrar giriş yapın veya yöneticinize başvurun.';
        } else {
          errorMsg += ': ' + (err.message || 'Bilinmeyen hata');
        }
        
        alert(errorMsg);
        this.loading = false;
      }
    });
  }

  // Status kontrolü için güçlü yardımcı metotlar
  isPendingApproval(status: string | undefined): boolean {
    if (!status) return true; // Status yoksa varsayılan olarak pending kabul et
    const normalized = status.trim().toUpperCase();
    return normalized === 'PENDING_APPROVAL' || normalized === 'PENDING';
  }

  isApproved(status: string | undefined): boolean {
    if (!status) return false;
    const normalized = status.trim().toUpperCase();
    return normalized === 'APPROVED' || normalized.includes('APPROVE');
  }

  isRejected(status: string | undefined): boolean {
    if (!status) return false;
    const normalized = status.trim().toUpperCase();
    return normalized === 'REJECTED' || normalized.includes('REJECT');
  }

  // Status sınıfını belirlemek için yardımcı metot
  getStatusClass(status: string | undefined): string {
    if (!status) return 'pending';
    
    const normalized = this.normalizeStatus(status);
    
    if (normalized === 'APPROVED') return 'approved';
    if (normalized === 'REJECTED') return 'rejected';
    return 'pending';
  }

  // Durum gösterimini formatlama
  formatStatus(status: string | undefined): string {
    if (!status) return 'Bekliyor';
    
    const normalized = this.normalizeStatus(status);
    
    if (normalized === 'APPROVED') return 'Onaylandı';
    if (normalized === 'REJECTED') return 'Reddedildi';
    return 'Onay Bekliyor';
  }

  // Durumun değerini normalize eden yardımcı metod
  private normalizeStatus(status: string): string {
    if (!status) return 'PENDING_APPROVAL';
    
    // Trim yapıp büyük harfe çevir
    const normalized = status.trim().toUpperCase();
    
    // Geçerli durumları kontrol et
    if (normalized === 'APPROVED' || normalized.includes('APPROVE')) return 'APPROVED';
    if (normalized === 'REJECTED' || normalized.includes('REJECT')) return 'REJECTED';
    return 'PENDING_APPROVAL';
  }
}
