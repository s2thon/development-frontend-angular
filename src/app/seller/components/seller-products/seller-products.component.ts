// src/app/seller/components/seller-products/seller-products.component.ts
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { SellerService } from '../../services/seller.service';
import { AuthService } from '../../../services/auth.service';
import { SellerProduct } from '../../models/product.model';

@Component({
  selector: 'app-seller-products',
  templateUrl: './seller-products.component.html',
  styleUrls: ['./seller-products.component.scss'],
  standalone: false
})
export class SellerProductsComponent implements OnInit {
  products: SellerProduct[] = [];
  loading = false;
  error: string = '';

  constructor(
    private sellerService: SellerService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Yüklemeyi başlat
    this.loadProducts();
  }

  // Ürünleri yükle - Sadece tek bir metod
  loadProducts(): void {
    this.loading = true;
    this.error = '';

    this.sellerService.getProducts().subscribe({
      next: (products) => {
        console.log('Products loaded:', products);
        this.products = products;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading products:', err);
        this.error = err.message || 'Ürünler yüklenemedi';
        this.loading = false;
      }
    });
  }

  // Yeni ürün ekleme sayfasına git
  navigateToAddProduct(): void {
    this.router.navigate(['/seller/products/new']);
  }
  
  // Ürün düzenleme sayfasına git
  editProduct(id: number): void {
    if (id) {
      this.router.navigate([`/seller/products/${id}/edit`]);
    } else {
      console.error('Invalid product ID for edit:', id);
    }
  }
  
  // Ürün silme işlemi
  deleteProduct(id: number): void {
    if (!confirm('Bu ürünü silmek istediğinizden emin misiniz?')) {
      return;
    }
    
    this.loading = true;
    this.error = '';

    this.sellerService.deleteProduct(id).subscribe({
      next: () => {
        console.log('Product deleted successfully');
        // Listeden sil
        this.products = this.products.filter(p => p.id !== id);
        this.loading = false;
      },
      error: (err) => {
        console.error('Error deleting product:', err);
        this.error = `Ürün silinemedi: ${err.message || 'Bilinmeyen hata'}`;
        this.loading = false;
      }
    });
  }

  // Resim yükleme hatası için güvenli tip dönüşümü
  handleImageError(event: Event): void {
    const imgElement = event.target as HTMLImageElement;
    if (imgElement) {
      // Base64 kodlanmış basit bir gri placeholder resim
      imgElement.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAMAAAD04JH5AAAAPFBMVEXm5ub////l5eX4+Pjo6Oj8/Pzr6+vv7+/z8/P19fXi4uL6+vowMDDR0dGjo6OQkJB6enpISEgZGRkAAABlEZAyAAABDUlEQVR4nO3Wi3KCQBAEUFgXkKcK//+tMcYYF9IdM5XOVPc5C1XT093sDgEAAAAAAAAAAAAAAMA/Yt2rlnJXnaTvutPlrJS7OElbfqplW8pdnaQumer0VHf5zL/EctNnLlJ8Kud259cubQ9JbYoL2Xblr6Y16so0mtK02laXnOUibX8xTurWcZC1SdpkltNz79KzzDLKKOvIrL22R+fSZB+ZbJW0jCzn0wnGPPOX4f6ULOtxa7Pcnv3UzC/TE1fL6WR5jn+w+ozk+uXp3nr+NE/zU5bp7Xr4/C5Je3w1W/nnfvtZbh9LP8OafEeWt7VHlnYjF6tSfl3vNrWk5z99JgEAAAAAAAAAAAAAAH7HGzqWEUdPRVuxAAAAAElFTkSuQmCC';
      // İkinci bir hata döngüsünü önlemek için
      imgElement.onerror = null;
    }
  }
}
