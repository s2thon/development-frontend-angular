import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { SellerService } from '../../services/seller.service';
import { ActivatedRoute, Router } from '@angular/router';
import { switchMap, of, throwError } from 'rxjs';
import { SellerProduct } from '../../models/product.model';
import { AuthService } from '../../../services/auth.service';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import {
  AiPriceAnalysisResponse,
  AiService,
} from '../../../services/ai.service';
import { ToastService } from '../../../services/toast.service';
import { Category } from '../../../models/category.model';

@Component({
  selector: 'app-seller-product-form',
  templateUrl: './seller-product-form.component.html',
  styleUrls: ['./seller-product-form.component.scss'],
  standalone: false,
})
export class SellerProductFormComponent implements OnInit {
  form!: FormGroup;
  isEdit = false;
  productId: number | null = null;
  submitting = false;
  errorMsg = '';
  categories: Category[] = [];
  loadingCategories = false;

  // --- YENİ AI DEĞİŞKENLERİ ---
  isGeneratingDescription = false;
  isGeneratingImage = false;
  previewImageSrc: SafeUrl | null = null;
  private generatedImageDataUrl: string | null = null;

  // --- FİYAT ANALİZİ İÇİN YENİ DEĞİŞKENLER ---
  isAnalyzingPrice = false;
  showPriceAnalysisModal = false;
  priceAnalysisResult: AiPriceAnalysisResponse | null = null;

  constructor(
    private fb: FormBuilder,
    private sellerService: SellerService,
    private route: ActivatedRoute,
    public router: Router,
    private authService: AuthService,

    private aiService: AiService,
    private sanitizer: DomSanitizer,
    private toastService: ToastService
  ) {}

  ngOnInit(): void {
    // 1. Form oluşturuluyor
    this.form = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      description: ['', Validators.required],
      price: [0, [Validators.required, Validators.min(0.01)]],
      stock: [0, [Validators.required, Validators.min(1)]],
      imageUrl: [''],
      categoryId: [null, Validators.required],
    });

    // Kategorileri yükle
    this.loadCategories();

    // 2. Edit mod kontrolü
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam && idParam !== 'new') {
      this.isEdit = true;
      this.productId = +idParam;

      this.sellerService
        .getProducts()
        .pipe(
          switchMap((list) => {
            const product = list.find((p) => p.id === this.productId);
            return product
              ? of(product)
              : throwError(() => new Error('Ürün bulunamadı'));
          })
        )
        .subscribe({
          next: (product) => this.form.patchValue(product),
          error: () => this.router.navigate(['/seller/products']),
        });
    }
  }

  // loadCategories metodunu sadeleştirelim
  loadCategories(): void {
    this.loadingCategories = true;
    this.sellerService.getCategories().subscribe({
      next: (categories) => {
        this.categories = categories;
        this.loadingCategories = false;
        console.log('Categories loaded for form:', this.categories);
      },
      error: (err) => {
        console.error('Error loading categories:', err);
        this.errorMsg = 'Failed to load categories.';
        this.loadingCategories = false;
      },
    });
  }

  generateDescription(): void {
    const name = this.form.get('name')?.value;
    const categoryId = this.form.get('categoryId')?.value;
    const category = this.categories.find((c) => c.id === Number(categoryId));

    if (!name || !category) {
      this.toastService.showToast(
        'Lütfen önce Ürün Adı ve Kategori seçin.',
        'error'
      );
      return;
    }

    this.isGeneratingDescription = true;
    this.aiService.generateDescription(name, category.name).subscribe({
      next: (desc) => {
        this.form.get('description')?.setValue(desc);
        this.toastService.showToast('Açıklama oluşturuldu!', 'success');
        this.isGeneratingDescription = false;
      },
      error: () => {
        this.toastService.showToast('Açıklama oluşturulamadı.', 'error');
        this.isGeneratingDescription = false;
      },
    });
  }

  generatePreviewImage(): void {
    const name = this.form.get('name')?.value;
    if (!name) {
      this.toastService.showToast('Lütfen önce Ürün Adı girin.', 'error');
      return;
    }

    this.isGeneratingImage = true;
    // URL alanını ve önizlemeyi temizle
    this.form.get('imageUrl')?.setValue('');
    this.previewImageSrc = null;
    this.generatedImageDataUrl = null;

    this.aiService.previewImage(name).subscribe({
      next: (dataUrl) => {
        this.generatedImageDataUrl = dataUrl;
        this.previewImageSrc = this.sanitizer.bypassSecurityTrustUrl(dataUrl);
        this.toastService.showToast('Görsel önizlemesi hazır!', 'success');
        this.isGeneratingImage = false;
      },
      error: () => {
        this.toastService.showToast('Görsel oluşturulamadı.', 'error');
        this.isGeneratingImage = false;
      },
    });
  }

  onSubmit(): void {
    // Görsel kontrolü
    if (!this.form.get('imageUrl')?.value && !this.generatedImageDataUrl) {
      this.errorMsg = 'Please provide an image URL or generate an AI image.';
      return;
    }

    if (this.form.invalid) {
      this.errorMsg = 'Please fill out all fields';
      return;
    }

    this.submitting = true;
    this.errorMsg = '';
    this.isAnalyzingPrice = true;

    const productName = this.form.get('name')?.value;
    const price = this.form.get('price')?.value;

    this.aiService.analyzePrice(productName, price).subscribe({
      next: (analysis) => {
        this.isAnalyzingPrice = false; // Analiz bitti

        // Backend'den bir hata mesajı gelirse veya rakip bulunamazsa
        if (analysis.error) {
          this.toastService.showToast(analysis.error, 'warning');
          // Analiz başarısız olsa da kullanıcıya soralım
          this.priceAnalysisResult = null; // Sonucu temizle
          // Direkt kaydetmek yerine yine de bir "onay" modalı gösterebiliriz.
          // Basit bir modal gösterip sormak daha iyi olabilir.
          // Şimdilik direkt kaydediyoruz:
          this.proceedToSave();
        } else {
          // Analiz başarılıysa, sonucu sakla ve modalı göster
          this.priceAnalysisResult = analysis;
          this.showPriceAnalysisModal = true;
        }
      },
      error: (err) => {
        // API'ye hiç ulaşılamazsa
        this.isAnalyzingPrice = false;
        this.submitting = false; // Tüm işlemleri durdur ve butonu aktif et
        this.errorMsg =
          'Could not reach the price analysis service. Please try again later.';
        console.error('Price analysis API error:', err);
      },
    });
  }

  proceedToSave(): void {
    this.showPriceAnalysisModal = false;
    this.submitting = true; // Kaydetme işleminin başladığını belirt
    this.errorMsg = '';

    if (this.generatedImageDataUrl) {
      this.aiService.saveImage(this.generatedImageDataUrl).subscribe({
        next: (response) => {
          this.form.get('imageUrl')?.setValue(response.image_url);
          this.saveProduct();
        },
        error: (err) => {
          this.errorMsg = 'AI görseli kaydedilemedi: ' + err.message;
          this.submitting = false;
        },
      });
    } else {
      this.saveProduct();
    }
  }

  cancelSave(): void {
    this.showPriceAnalysisModal = false;
    this.submitting = false; // Butonları tekrar aktif hale getir
    this.isAnalyzingPrice = false;
  }

  /**
   * Analiz durumuna göre CSS sınıfı döndürür (HTML'de kullanılır).
   */
  getStatusClass(status: string): string {
    switch (status) {
      case 'İDEAL':
        return 'status-ideal';
      case 'YÜKSEK':
        return 'status-high';
      case 'ÇOK YÜKSEK':
        return 'status-very-high';
      case 'ÇOK DÜŞÜK':
        return 'status-very-low';
      default:
        return '';
    }
  }

  /** Tekrarlanan kodu önlemek için yardımcı fonksiyon */
  private saveProduct(): void {
    const formValue = this.form.value;
    const product: SellerProduct = {
      id: this.isEdit && this.productId ? this.productId : undefined,
      name: formValue.name,
      description: formValue.description,
      price: Number(formValue.price),
      stock: Number(formValue.stock),
      imageUrl: formValue.imageUrl, // Artık bu alanda ya manuel girilen ya da AI'dan gelen URL var
      categoryId: Number(formValue.categoryId),
    };

    const action = this.isEdit
      ? this.sellerService.updateProduct(this.productId!, product)
      : this.sellerService.createProduct(product);

    action.subscribe({
      next: () => {
        this.toastService.showToast(
          `Product successfully ${this.isEdit ? 'updated' : 'added'}!`,
          'success'
        );
        this.router.navigate(['/seller/products']);
      },
      error: (err) => {
        this.errorMsg = err.message || 'Bir hata oluştu';
        this.submitting = false;
      },
    });
  }
}
