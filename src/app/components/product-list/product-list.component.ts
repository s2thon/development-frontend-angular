import { Component, HostListener, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router, Params } from '@angular/router';
import { Subject, Subscription, combineLatest, interval } from 'rxjs';
import {
  debounceTime,
  distinctUntilChanged,
  startWith,
  switchMap,
  tap,
} from 'rxjs/operators';
import { trigger, transition, style, animate } from '@angular/animations';

import { ProductService } from '../../services/product.service';
import { CategoryService } from '../../services/category.service'; // CategoryService'i import et
import { Product } from '../../models/product.model';
import { Category } from '../../models/category.model'; // Category modelini import et

@Component({
  selector: 'app-product-list',
  templateUrl: './product-list.component.html',
  styleUrls: ['./product-list.component.scss'],
  standalone: false,
  animations: [
    trigger('dropdownFadeSlide', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-10px)' }),
        animate(
          '200ms ease-out',
          style({ opacity: 1, transform: 'translateY(0)' })
        ),
      ]),
      transition(':leave', [
        animate(
          '150ms ease-in',
          style({ opacity: 0, transform: 'translateY(-10px)' })
        ),
      ]),
    ]),
  ],
})
export class ProductListComponent implements OnInit, OnDestroy {
  products: Product[] = [];
  allCategories: Category[] = [];

  selectedCategoryId: number | null = null;
  searchTerm = '';
  selectedSort = '';
  minPrice: number | null = null;
  maxPrice: number | null = null;

  showFilters = false;
  sortPanelOpen = false;
  minPriceInvalid = false;
  maxPriceInvalid = false;
  isLoading = false;

  // Featured carousel properties
  featuredProducts: Product[] = [];
  currentIndex = 0;
  private carouselSubscription?: Subscription;

  // --- RXJS SUBJECTS FOR REACTIVE FILTERING ---
  // Arama input'undaki her değişikliği yakalamak için
  private searchSubject = new Subject<string>();

  // Diğer tüm filtre değişikliklerini tetiklemek için
  private filtersUpdateSubject = new Subject<void>();

  private componentSubscriptions = new Subscription();

  constructor(
    private productService: ProductService,
    private categoryService: CategoryService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.isLoading = true; // Yüklenmeyi başlat
    // 1. Tüm kategorileri yükle (filtre dropdown'ı için)
    this.loadAllCategories();

    // 2. Filtreleri ve ürünleri reaktif olarak yönet
    this.setupReactiveFiltering();

    // 3. Carousel için ilk ürünleri yükle (isteğe bağlı)
    this.setupFeaturedProducts();
  }

  ngOnDestroy(): void {
    // Component yok olduğunda tüm abonelikleri temizle
    this.componentSubscriptions.unsubscribe();
  }

  private loadAllCategories(): void {
    // BU BLOK OLDUĞU GİBİ VAR MI?
    const sub = this.categoryService.getAllCategories().subscribe({
      next: (categories) => {
        this.allCategories = categories;
        console.log('KATEGORİLER YÜKLENDİ:', this.allCategories); // Hata ayıklama için log ekle
      },
      error: (err) => {
        console.error('KATEGORİLER YÜKLENEMEDİ:', err);
      },
    });
    this.componentSubscriptions.add(sub);
  }

  private setupReactiveFiltering(): void {
    // combineLatest'in çalışması için TÜM kaynakların en az bir kere değer yayması gerekir.
    // searchSubject'in başlangıç değeri yoksa, zincir kullanıcı bir şey yazana kadar başlamaz.
    const search$ = this.searchSubject.pipe(
      debounceTime(400),
      distinctUntilChanged(),
      startWith('') // BAŞLANGIÇ DEĞERİ EKLEDİK!
    );

    const filtersUpdate$ = this.filtersUpdateSubject.pipe(startWith(null));

    const combinedFilters$ = combineLatest([this.route.queryParams, search$]);

    console.log('FİLTRELEME ZİNCİRİ KURULDU');

    const sub = combinedFilters$
      .pipe(
        tap(([params, term]) => {
          // Bu log sonsuz döngüde mi kontrol et
          console.log('%cFiltreler Değişti:', 'color: orange', {
            params,
            term,
          });
          this.selectedCategoryId = params['categoryId']
            ? +params['categoryId']
            : null;
          this.searchTerm = term;
          this.isLoading = true;
        }),
        switchMap(() => {
          console.log("%cBackend'e istek atılıyor:", 'color: blue', {
            categoryId: this.selectedCategoryId,
          });
          return this.productService.getProducts({
            categoryId: this.selectedCategoryId,
          });
        })
      )
      .subscribe({
        next: (products) => {
          console.log('%cÜrünler BAŞARIYLA alındı:', 'color: green', products);
          this.products = products;
          this.applyClientSideFilters(); // Client-side filtreleri uygula
          this.isLoading = false; // YÜKLENME BİTTİ
        },
        error: (err) => {
          console.error('%cHATA: Ürünler alınamadı!', 'color: red', err);
          this.isLoading = false; // Hata durumunda da yüklenmeyi bitir
        },
      });

    this.componentSubscriptions.add(sub);
  }

  // Sadece client-side'da kalacak filtreler (arama, fiyat, sıralama)
  private applyClientSideFilters(): void {
    let tempProducts = [...this.products];
    const term = this.searchTerm.trim().toLowerCase();

    // Metin arama (backend'den filtrelenmediyse)
    if (term) {
      tempProducts = tempProducts.filter((p) =>
        p.name.toLowerCase().includes(term)
      );
    }
    // Fiyat aralığı
    if (this.minPrice != null) {
      tempProducts = tempProducts.filter((p) => p.price >= this.minPrice!);
    }
    if (this.maxPrice != null) {
      tempProducts = tempProducts.filter((p) => p.price <= this.maxPrice!);
    }

    this.products = tempProducts;
    this.sortProducts(); // Sıralamayı uygula
  }

  sortProducts(): void {
    switch (this.selectedSort) {
      case 'priceAsc':
        this.products.sort((a, b) => a.price - b.price);
        break;
      case 'priceDesc':
        this.products.sort((a, b) => b.price - a.price);
        break;
      case 'ratingDesc':
        this.products.sort((a, b) => (b.rate ?? 0) - (a.rate ?? 0));
        break;
      case 'nameAsc':
        this.products.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default:
        break;
    }
  }

  toggleFilterPanel(): void {
    this.showFilters = !this.showFilters;
  }
  toggleSortPanel(): void {
    this.sortPanelOpen = !this.sortPanelOpen;
  }

  /**
   * YENİ: Kategori çipine tıklandığında bu metod çağrılır.
   * @param categoryId Filtrelenecek kategorinin ID'si veya temizlemek için null.
   */
  selectCategoryByChip(categoryId: number | null): void {
    // Sadece URL'i güncellememiz yeterli.
    // `route.queryParams` aboneliğimiz geri kalan her şeyi halledecek.
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { categoryId: categoryId },
      queryParamsHandling: 'merge', // Diğer query parametrelerini koru
    });
  }

  onCategoryChange(): void {
    // Kategori değiştiğinde URL'i güncelle.
    // Bu, `route.queryParams`'i tetikleyecek ve ürünler otomatik olarak yüklenecek.
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { categoryId: this.selectedCategoryId || null }, // Boşsa parametreyi kaldır
      queryParamsHandling: 'merge',
    });
  }

  onSearchInput(event: Event): void {
    const term = (event.target as HTMLInputElement).value;
    this.searchSubject.next(term);
  }

  onClientFilterChange(): void {
    // Fiyat, sıralama gibi client-side filtreler değiştiğinde tetiklenir
    this.filtersUpdateSubject.next();
  }

  clearAllFilters(): void {
    this.selectedCategoryId = null;
    this.searchTerm = '';
    this.selectedSort = '';
    this.minPrice = this.maxPrice = null;

    // Arama input'unu temizle (eğer bir template ref varsa)
    // this.searchInput.nativeElement.value = '';

    this.onCategoryChange(); // URL'i temizle
    this.searchSubject.next(''); // Arama'yı temizle
  }

  public validateMinPrice(): void {
    this.minPriceInvalid =
      this.minPrice !== null && (isNaN(this.minPrice) || this.minPrice < 0);
  }
  public validateMaxPrice(): void {
    this.maxPriceInvalid =
      this.maxPrice !== null && (isNaN(this.maxPrice) || this.maxPrice < 0);
  }

  @HostListener('document:click', ['$event.target'])
  onClickOutside(target: HTMLElement): void {
    const sortBtn = document.querySelector('.sort-toggle');
    const sortPanel = document.querySelector('.sort-panel');
    const filterBtn = document.querySelector('.filter-toggle');
    const filterPanel = document.querySelector('.filter-panel');

    if (
      this.sortPanelOpen &&
      sortPanel &&
      !sortPanel.contains(target) &&
      sortBtn &&
      !sortBtn.contains(target)
    ) {
      this.sortPanelOpen = false;
    }
    if (
      this.showFilters &&
      filterPanel &&
      !filterPanel.contains(target) &&
      filterBtn &&
      !filterBtn.contains(target)
    ) {
      this.showFilters = false;
    }
  }

  // Select random products for the carousel
  selectRandomFeaturedProducts(count: number): void {
    // Make a copy of the products array to avoid modifying the original
    const productsCopy = [...this.products];

    // Shuffle the array
    for (let i = productsCopy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [productsCopy[i], productsCopy[j]] = [productsCopy[j], productsCopy[i]];
    }

    // Take the first 'count' products
    this.featuredProducts = productsCopy.slice(0, count);
  }

  private setupFeaturedProducts(): void {
    // Carousel için rastgele ürünleri yükle
    this.productService.getProducts({}).subscribe((allProducts) => {
      const shuffled = [...allProducts].sort(() => 0.5 - Math.random());
      this.featuredProducts = shuffled.slice(0, 5);
      this.startCarousel();
    });
  }

  // Start the automatic carousel rotation
  startCarousel(): void {
    this.carouselSubscription = interval(3000).subscribe(() => {
      this.nextSlide();
    });
  }

  // Navigate to the next slide
  nextSlide(): void {
    this.currentIndex = (this.currentIndex + 1) % this.featuredProducts.length;
  }

  // Navigate to the previous slide
  prevSlide(): void {
    this.currentIndex =
      (this.currentIndex - 1 + this.featuredProducts.length) %
      this.featuredProducts.length;
  }

  // Set the current slide
  setCurrentSlide(index: number): void {
    this.currentIndex = index;
  }

  // Navigate to the product details page
  navigateToProduct(id: number): void {
    // Doğrudan review sayfasına yönlendir
    this.router.navigate(['/product', id, 'review']);
  }
}
