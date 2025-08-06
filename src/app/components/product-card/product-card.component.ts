import { Component, Input, OnInit } from '@angular/core';
import { Product } from '../../models/product.model';
import { Router } from '@angular/router';
import { ToastService } from '../../services/toast.service';
import { CartService } from '../../services/cart.service';
import { FavoriteService } from '../../services/favorite.service';
import { Category } from '../../models/category.model';

@Component({
  selector: 'app-product-card',
  templateUrl: './product-card.component.html',
  styleUrls: ['./product-card.component.scss'],
  standalone: false,
})
export class ProductCardComponent implements OnInit {
  @Input() product!: Product;
  @Input() allCategories: Category[] = [];

  categoryName = 'Unknown';
  addedToCart = false;
  isFavorite = false;
  descriptionHtml: string = '';

  constructor(
    private cartService: CartService,
    private toastService: ToastService,
    private favoriteService: FavoriteService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Favori durumunu kontrol et (FavoriteService kullanarak)
    this.isFavorite = this.favoriteService.isFavorite(this.product.id);
    this.descriptionHtml = (this.product.description ?? '').replace(
      /\n/g,
      '<br>'
    );

    // Set the category name based on the categoryId
    this.setCategoryName();
  }

  ngOnChanges(): void {
    // Güncellemeler olduğunda kategori adını ayarla
    this.setCategoryName();
  }

  private setCategoryName(): void {
    if (
      this.product &&
      this.product.categoryId &&
      this.allCategories.length > 0
    ) {
      const foundCategory = this.allCategories.find(
        (c) => c.id === this.product.categoryId
      );
      this.categoryName = foundCategory ? foundCategory.name : 'Unknown';
    }
  }

  // Sepete ekle
  addToCart(): void {
    this.cartService.addToCart(this.product);
    this.addedToCart = true;
    this.toastService.showToast(`${this.product.name} added to cart!`);

    // Geçici olarak "Added" göster
    setTimeout(() => {
      this.addedToCart = false;
    }, 2000);
  }

  // Favorilere ekle/çıkar (FavoriteService kullanarak)
  toggleFavorite(): void {
    if (this.isFavorite) {
      this.favoriteService.removeFavorites(this.product.id);
      this.toastService.showToast(
        `${this.product.name} removed from favorites`
      );
    } else {
      this.favoriteService.addFavorites(this.product);
      this.toastService.showToast(`${this.product.name} added to favorites!`);
    }
    this.isFavorite = !this.isFavorite; // Durumu anında güncelle
  }

  // Yorum sayfasına yönlendiren metod - tekrar eklendi
  goToReview(): void {
    this.router.navigate(['/product', this.product.id, 'review']);
  }
}
