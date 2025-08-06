// src/app/components/product-review/product-review.component.ts

import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { Product } from '../../models/product.model';
import { ToastService } from '../../services/toast.service';
import { ReviewService } from '../../services/review.service';
import { Review } from '../../models/review.model';
import { Location } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-product-review',
  templateUrl: './product-review.component.html',
  styleUrls: ['./product-review.component.scss'],
  standalone: false,
})
export class ProductReviewComponent implements OnInit {
  product: Product | null = null;
  isLoading = true;
  isSubmitting = false; // Butonun tekrar tekrar basılmasını engellemek için

  // Yeni review için form modelleri
  newRating: number | null = null;
  newComment = '';

  hoverRating = 0; // Yıldız hover durumu için

  constructor(
    private route: ActivatedRoute,
    private productService: ProductService,
    private reviewService: ReviewService,
    private authService: AuthService,
    private toastService: ToastService,
    private location: Location // Location servisini enjekte ettik
  ) {}

  ngOnInit(): void {
    const productId = this.route.snapshot.paramMap.get('id');
    if (productId) {
      this.loadProductDetails(+productId);
    } else {
      // ID yoksa, hata göster ve geri dön
      this.toastService.showToast('Product ID not found!');
      this.isLoading = false;
      this.goBack();
    }
  }

  loadProductDetails(id: number): void {
    this.isLoading = true;
    this.productService.getProductById(id).subscribe({
      next: (productData) => {
        this.product = productData;
        this.isLoading = false;
        console.log('Ürün ve mevcut yorumlar yüklendi:', this.product);
      },
      error: () => {
        this.toastService.showToast('Failed to load product details.');
        this.isLoading = false;
        this.goBack();
      },
    });
  }

  submitFeedback(): void {
    if (!this.product || this.isSubmitting) return;

    if (this.newRating === null || this.newRating === 0) {
      this.toastService.showToast('Please select a rating.');
      return;
    }

    // --- KULLANICI ID'SİNİ DOĞRU ŞEKİLDE AL ---
    const userId = this.authService.getUserId();
    if (!userId) {
      this.toastService.showToast('You must be logged in to leave a review.');
      // İsteğe bağlı olarak login sayfasına yönlendirilebilir
      // this.router.navigate(['/login']);
      return;
    }

    this.isSubmitting = true;
    const productId = this.product.id;

    this.reviewService
      .add(productId, userId, this.newComment.trim(), this.newRating)
      .subscribe({
        next: (newReview: Review) => {
          this.toastService.showToast('Feedback submitted successfully!');

          // --- Ürünün review listesini GÜNCELLE ---
          // Gelen yeni review'ı listenin başına ekle
          if (this.product) {
            this.product.reviews = [newReview, ...(this.product.reviews || [])];
          }

          // Formu temizle
          this.newComment = '';
          this.newRating = null;
          this.isSubmitting = false;
        },
        error: (err: HttpErrorResponse) => {
          // --- DETAYLI HATA YÖNETİMİ ---
          if (err.status === 403) {
            this.toastService.showToast(
              'Error: You do not have permission to perform this action.'
            );
            console.error(
              'Forbidden error. Check backend SecurityConfig and user roles.',
              err
            );
          } else if (err.status === 401) {
            this.toastService.showToast(
              'Error: You are not authenticated. Please log in.'
            );
          } else {
            this.toastService.showToast(
              'Failed to submit feedback. Please try again.'
            );
            console.error('Error submitting review:', err);
          }
          this.isSubmitting = false;
        },
      });
  }

  goBack(): void {
    // İlk olarak önceki sayfaya dönmeyi deneyelim
    this.location.back();

    // Alternatif olarak doğrudan anasayfaya gitme seçeneği:
    // this.router.navigate(['/']);
  }
}
