import { Component, OnInit } from '@angular/core';
import { ProductService } from '../../services/product.service';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Product } from '../../models/product.model';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { AiService } from '../../services/ai.service';
import { ToastService } from '../../services/toast.service';
import { CategoryService } from '../../services/category.service';
import { Category } from '../../models/category.model';

@Component({
  selector: 'app-product-add',
  templateUrl: './product-add.component.html',
  styleUrls: ['./product-add.component.scss'],
  standalone: false,
})
export class ProductAddComponent implements OnInit {
  name = '';
  description = '';
  price: number | null = null;
  stock: number | null = null; // Stok eklendi
  categoryId: number | null = null;
  selectedFile: File | null = null;
  errorMessage = '';

  // Kategorileri dropdown'da göstermek için
  allCategories: Category[] = [];

  // AI özellikleri için yeni durum değişkenleri
  isGeneratingDescription = false;
  isGeneratingImage = false;
  previewImageSrc: SafeUrl | null = null;
  generatedImageDataUrl: string | null = null;

  constructor(
    private productService: ProductService,
    private categoryService: CategoryService, // Inject edildi
    private http: HttpClient,
    private router: Router,
    private aiService: AiService,
    private sanitizer: DomSanitizer,
    private toastService: ToastService
  ) {}

  ngOnInit(): void {
    // Component yüklendiğinde kategorileri çek
    this.loadAllCategories();
  }

  private loadAllCategories(): void {
    this.categoryService.getAllCategories().subscribe((cats) => {
      this.allCategories = cats;
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length) {
      this.selectedFile = input.files[0];
      // Kullanıcı dosya seçerse, AI görsel önizlemesini temizle
      this.previewImageSrc = null;
      this.generatedImageDataUrl = null;
    }
  }

  /** Yapay Zeka ile Açıklama Oluşturma */
  generateDescription(): void {
    const selectedCategory = this.allCategories.find(
      (c) => c.id === this.categoryId
    );
    const categoryName = selectedCategory ? selectedCategory.name : '';

    if (!this.name || !this.categoryId) {
      this.toastService.showToast(
        'Please enter Product Name and Category first.'
      );
      return;
    }
    this.isGeneratingDescription = true;
    this.aiService.generateDescription(this.name, categoryName).subscribe({
      next: (desc) => {
        this.description = desc;
        this.toastService.showToast('Description generated successfully!');
        this.isGeneratingDescription = false;
      },
      error: () => {
        this.toastService.showToast('Failed to generate description.');
        this.isGeneratingDescription = false;
      },
    });
  }

  /** Yapay Zeka ile Görsel Oluşturma */
  generatePreviewImage(): void {
    if (!this.name) {
      this.toastService.showToast('Please enter Product Name first.');
      return;
    }
    this.isGeneratingImage = true;
    // Yeni bir görsel oluştururken eskileri temizle
    this.selectedFile = null;
    this.previewImageSrc = null;
    this.generatedImageDataUrl = null;

    this.aiService.previewImage(this.name).subscribe({
      next: (dataUrl) => {
        this.generatedImageDataUrl = dataUrl;
        this.previewImageSrc = this.sanitizer.bypassSecurityTrustUrl(dataUrl);
        this.toastService.showToast('Image preview is ready!');
        this.isGeneratingImage = false;
      },
      error: () => {
        this.toastService.showToast('Failed to generate image.');
        this.isGeneratingImage = false;
      },
    });
  }

  addProduct(): void {
    this.errorMessage = '';
    if (
      !this.name ||
      !this.description ||
      this.price === null ||
      this.stock === null ||
      this.categoryId === null
    ) {
      this.errorMessage = 'All fields are required.';
      return;
    }
    if (!this.selectedFile && !this.generatedImageDataUrl) {
      this.errorMessage = 'Please select an image or generate one with AI.';
      return;
    }

    // AI ile görsel oluşturulduysa bu yolu izle
    if (this.generatedImageDataUrl) {
      this.aiService.saveImage(this.generatedImageDataUrl).subscribe({
        next: (response) => {
          this.createProductWithUrl(response.image_url);
        },
        error: () => (this.errorMessage = 'Failed to save AI generated image.'),
      });
    }

    // Kullanıcı dosya yüklediyse bu yolu izle (orijinal kodunuz)
    else if (this.selectedFile) {
      const formData = new FormData();
      formData.append('image', this.selectedFile);

      this.http
        .post('/api/products/upload', formData, { responseType: 'text' })
        .subscribe({
          next: (imageUrl) => {
            this.createProductWithUrl(imageUrl);
          },
          error: () => (this.errorMessage = 'Failed to upload image.'),
        });
    }
  }

  /** Tekrarlanan kodu önlemek için yardımcı fonksiyon */
  /** Tekrarlanan kodu önlemek için yardımcı fonksiyon - GÜNCELLENDİ */
  private createProductWithUrl(imageUrl: string): void {
    // Product modelimize ve backend DTO'muza uygun bir obje oluşturuyoruz.
    const newProduct: Partial<Product> = {
      name: this.name,
      description: this.description,
      price: this.price!,
      stock: this.stock!,
      categoryId: this.categoryId!,
      imageUrl: imageUrl,
      rate: 0, // Yeni ürünün puanı 0
    };

    this.productService.createProduct(newProduct).subscribe({
      next: () => {
        this.toastService.showToast('Product added successfully!');
        this.router.navigate(['/seller/dashboard']); // Veya ürün listesine
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Failed to create product.';
      },
    });
  }
}
