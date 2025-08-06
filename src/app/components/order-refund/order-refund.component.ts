import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { RefundService } from '../../services/refund.service';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-order-refund',
  templateUrl: './order-refund.component.html',
  styleUrls: ['./order-refund.component.scss'],
  standalone: false
})
export class OrderRefundComponent implements OnInit {
  orderId!: number;
  orderItemId!: number;
  refundForm!: FormGroup;
  loading = false;
  error = '';

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private refundService: RefundService,
    private authService: AuthService,
    private toastService: ToastService
  ) { }

  ngOnInit(): void {
    this.orderId = Number(this.route.snapshot.paramMap.get('orderId'));
    this.orderItemId = Number(this.route.snapshot.paramMap.get('orderItemId'));

    if (!this.orderId || !this.orderItemId) {
      this.error = 'Geçersiz sipariş veya ürün ID\'si';
      return;
    }

    this.refundForm = this.fb.group({
      reason: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(500)]]
    });
  }

  onSubmit(): void {
    if (this.refundForm.invalid) {
      return;
    }

    this.loading = true;
    const userId = this.authService.getUserId();
    
    if (!userId) {
      this.error = 'Kullanıcı bilgisi bulunamadı. Lütfen tekrar giriş yapın.';
      this.loading = false;
      return;
    }

    const request = {
      orderId: this.orderId,
      orderItemId: this.orderItemId,
      userId: userId,
      reason: this.refundForm.value.reason
    };

    this.refundService.requestRefund(request).subscribe({
      next: (response) => {
        this.loading = false;
        this.toastService.showToast('İade talebiniz başarıyla oluşturuldu.');
        this.router.navigate(['/account']);
      },
      error: (err) => {
        this.loading = false;
        this.error = err.error?.error || 'İade talebiniz oluşturulamadı.';
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/account']);
  }
}