import { Component, OnInit } from '@angular/core';
import { ToastService } from '../../../services/toast.service';
import { Refund } from '../../../models/refund.model';
import { RefundService } from '../../../services/refund.service';

@Component({
  selector: 'app-refund-management',
  templateUrl: './refund-management.component.html',
  styleUrls: ['./refund-management.component.scss'],
  standalone: false
})
export class RefundManagementComponent implements OnInit {
  refunds: Refund[] = [];
  filteredRefunds: Refund[] = [];
  loading = false;
  error = '';
  statusFilter = 'REQUESTED';
  adminNote = '';
  selectedRefund: Refund | null = null;

  constructor(
    private refundService: RefundService,
    private toastService: ToastService
  ) { }

  ngOnInit(): void {
    this.loadRefunds();
  }

  loadRefunds(): void {
    this.loading = true;
    this.error = '';
    
    this.refundService.getAllRefunds().subscribe({
      next: (refunds) => {
        this.refunds = refunds;
        this.applyFilter(this.statusFilter);
        this.loading = false;
      },
      error: (err) => {
        console.error('İade talepleri yüklenirken hata:', err);
        this.error = 'İade talepleri yüklenemedi';
        this.loading = false;
      }
    });
  }

  applyFilter(status: string): void {
    this.statusFilter = status;
    if (status === 'ALL') {
      this.filteredRefunds = this.refunds;
    } else {
      this.filteredRefunds = this.refunds.filter(r => r.status === status);
    }
  }

  // İade talebini onaylama modalını açar
  openApproveDialog(refund: Refund): void {
    this.selectedRefund = refund;
    this.adminNote = '';
    const dialog = document.getElementById('approveDialog');
    if (dialog) dialog.style.display = 'flex';
  }

  // İade talebini reddetme modalını açar
  openRejectDialog(refund: Refund): void {
    this.selectedRefund = refund;
    this.adminNote = '';
    const dialog = document.getElementById('rejectDialog');
    if (dialog) dialog.style.display = 'flex';
  }

  // Herhangi bir modalı kapatır
  closeDialog(): void {
    const approveDialog = document.getElementById('approveDialog');
    const rejectDialog = document.getElementById('rejectDialog');
    if (approveDialog) approveDialog.style.display = 'none';
    if (rejectDialog) rejectDialog.style.display = 'none';
    this.selectedRefund = null;
    this.adminNote = '';
  }

  // İade talebini onaylama işlemi
  approveRefund(): void {
    if (!this.selectedRefund) return;
    
    this.loading = true;
    
    // updateRefundStatus yerine approveRefund kullanın
    this.refundService.approveRefund(this.selectedRefund.id, this.adminNote).subscribe({
      next: () => {
        this.toastService.showToast('İade talebi başarıyla onaylandı', 'success');
        this.loadRefunds();
        this.closeDialog();
        this.loading = false;
      },
      error: (err) => {
        console.error('İade talebi onaylanırken hata:', err);
        this.toastService.showToast('İade talebi onaylanamadı', 'error');
        this.loading = false;
      }
    });
  }

  // İade talebini reddetme işlemi
  rejectRefund(): void {
    if (!this.selectedRefund) return;
    
    this.loading = true;
    
    // updateRefundStatus yerine rejectRefund kullanın
    this.refundService.rejectRefund(this.selectedRefund.id, this.adminNote).subscribe({
      next: () => {
        this.toastService.showToast('İade talebi reddedildi', 'info');
        this.loadRefunds();
        this.closeDialog();
        this.loading = false;
      },
      error: (err) => {
        console.error('İade talebi reddedilirken hata:', err);
        this.toastService.showToast('İade talebi reddedilemedi', 'error');
        this.loading = false;
      }
    });
  }

  // Tarih formatı için yardımcı metod
  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleString();
  }

  // Duruma göre renk sınıfı döndüren yardımcı metod
  getStatusClass(status: string): string {
    switch (status) {
      case 'REQUESTED': return 'status-requested';
      case 'APPROVED': return 'status-approved';
      case 'REJECTED': return 'status-rejected';
      case 'COMPLETED': return 'status-completed';
      default: return '';
    }
  }
}