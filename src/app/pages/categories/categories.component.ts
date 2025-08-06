// src/app/pages/categories/categories.component.ts

import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { Category } from '../../models/category.model';
import { CategoryService } from '../../services/category.service';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './categories.component.html',
  styleUrls: ['./categories.component.scss'],
})
export class CategoriesComponent implements OnInit {
  /** Statik kategori listesi; sunucudan çekecekseniz burada servis çağırıp doldurabilirsiniz */
  categories: Category[] = [];

  private iconMap: { [key: string]: string } = {
    Smartphones: 'fas fa-mobile-alt',
    Laptops: 'fas fa-laptop',
    Cameras: 'fas fa-camera',
    Fashion: 'fas fa-tshirt',
    Watches: 'fas fa-clock',
    'Home Appliances': 'fas fa-blender',
    Books: 'fas fa-book',
    Sports: 'fas fa-football-ball',
    Gaming: 'fas fa-gamepad',
    Monitors: 'fas fa-desktop',
    Cosmetics: 'fas fa-spray-can',
    Supermarket: 'fas fa-shopping-basket',
    Toys: 'fas fa-puzzle-piece',
    Others: 'fas fa-ellipsis-h',
  };

  constructor(
    private router: Router,
    private auth: AuthService,
    private categoryService: CategoryService
  ) {}

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.categoryService.getAllCategories().subscribe((cats) => {
      // Backend'den gelen kategorilere ikonları ekleyelim.
      this.categories = cats.map((cat) => ({
        ...cat,
        icon: this.iconMap[cat.name] || 'fas fa-tag', // Eşleşme yoksa varsayılan ikon
      }));
    });
  }

  /** Kart tıklandığında ürün sayfasına kategori adıyla yönlendirir */
  goToCategory(category: Category): void {
    this.router.navigate(['/products'], {
      queryParams: { category: category.id }, // categoryId yerine category ve ID yerine name kullan
    });
  }

  private getSellerId(): number {
    const id = this.auth.getUserId();
    return id ? +id : -1; // Returns -1 if userId is null/undefined
  }
}
