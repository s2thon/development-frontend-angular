import { Component, OnInit, HostListener } from '@angular/core';
import { AuthService } from './services/auth.service';
import {
  Router,
  NavigationStart,
  Event as NavigationEvent,
} from '@angular/router';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  standalone: false,
})
export class AppComponent implements OnInit {
  title = 'S2thon Shop';
  isUser = false;

  isScrolled = false; // Scroll kontrolü için değişken

  constructor(private authService: AuthService, private router: Router) {}

  @HostListener('window:scroll', [])
  onWindowScroll() {
    this.isScrolled = window.scrollY > 10;
    // Eğer scroll 10px üzerindeyse navbar'a farklı class vereceğiz
  }

  ngOnInit() {
    // Component ilk yüklendiğinde rolü kontrol et
    this.isUser = this.authService.hasRole('USER');

    // Her sayfa geçişinde token ve rol kontrolü yap
    this.router.events.subscribe((event: NavigationEvent) => {
      if (event instanceof NavigationStart) {
        // Kullanıcı rolünü her sayfa geçişinde güncelle
        this.isUser = this.authService.hasRole('USER');

        // Token durumunu kontrol et
        const token = localStorage.getItem('auth_token');
        console.log(
          `Sayfa geçişi: ${event.url}, Token durumu: ${!!token}, isUser: ${
            this.isUser
          }`
        );
      }
    });
  }
}
