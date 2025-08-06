import { Component, OnInit, OnDestroy } from '@angular/core';
import { ToastService, Toast } from '../../services/toast.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-toast',
  templateUrl: './toast.component.html',
  styleUrls: ['./toast.component.scss'],
  standalone: false
})
export class ToastComponent implements OnInit, OnDestroy {
  message: string = '';
  type: string = 'info';
  showToast: boolean = false;
  private toastSubscription?: Subscription;

  constructor(private toastService: ToastService) { }

  ngOnInit(): void {
    // 'toastState' yerine 'toast$' kullanın
    this.toastSubscription = this.toastService.toast$.subscribe((toast: Toast) => {
      this.message = toast.message;
      this.type = toast.type;
      this.showToast = true;
      
      // 3 saniye sonra otomatik kapat
      setTimeout(() => {
        this.showToast = false;
      }, 3000);
    });
  }

  closeToast(): void {
    this.showToast = false;
  }

  ngOnDestroy(): void {
    if (this.toastSubscription) {
      this.toastSubscription.unsubscribe();
    }
  }
}
