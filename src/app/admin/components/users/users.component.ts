// src/app/admin/components/users/users.component.ts
import { Component, OnInit } from '@angular/core';
import { AdminService } from '../../services/admin.service';
import { AdminUser } from '../../adminModels/adminUser.model';

@Component({
  selector: 'app-users',
  templateUrl: './users.component.html',
  styleUrls: ['./users.component.scss'],
  standalone: false
})
export class UsersComponent implements OnInit {
  users: AdminUser[] = [];
  loading = false;
  error = '';

  constructor(private adminService: AdminService) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(role: string = 'USER'): void { // Varsayılan olarak USER rolü
    this.loading = true;
    this.adminService.getUsers(role).subscribe({
      next: (data) => {
        this.users = data;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Kullanıcılar yüklenirken bir hata oluştu: ' + err.message;
        this.loading = false;
      }
    });
  }

  // Rol filtreleme için
  filterByRole(role: string): void {
    this.loadUsers(role);
  }

  banUser(id: number): void {
    if (!confirm('Are you sure you want to ban this user?')) {
      return;
    }
    
    this.loading = true;
    
    this.adminService.banUser(id).subscribe({
      next: (updatedUser) => {
        this.loading = false;
        
        // Kullanıcıyı listede güncelle
        const index = this.users.findIndex(user => user.id === id);
        if (index !== -1) {
          this.users[index].isBanned = true;
        } else {
          // Tam güncel listeyi almak için yeniden yükleme yapabilirsiniz
          this.loadUsers();
        }
      },
      error: (err) => {
        console.error('Failed to ban user', err);
        this.loading = false;
        this.error = err.message || 'Kullanıcı banlanırken bir hata oluştu.';
        
        // 5 saniye sonra hata mesajını temizle
        setTimeout(() => this.error = '', 5000);
      }
    });
  }

  unbanUser(id: number): void {
    if (!confirm('Are you sure you want to unban this user?')) {
      return;
    }
    
    this.loading = true;
    
    this.adminService.unbanUser(id).subscribe({
      next: (updatedUser) => {
        this.loading = false;
        
        // Kullanıcıyı listede güncelle
        const index = this.users.findIndex(user => user.id === id);
        if (index !== -1) {
          this.users[index].isBanned = false;
        } else {
          // Tam güncel listeyi almak için yeniden yükleme yapabilirsiniz
          this.loadUsers();
        }
      },
      error: (err) => {
        console.error('Failed to unban user', err);
        this.loading = false;
        this.error = err.message || 'Kullanıcı banı kaldırılırken bir hata oluştu.';
        
        // 5 saniye sonra hata mesajını temizle
        setTimeout(() => this.error = '', 5000);
      }
    });
  }
}
