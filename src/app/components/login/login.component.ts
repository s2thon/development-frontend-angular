import { Component, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  standalone: false
})
export class LoginComponent implements OnInit {
  email: string = '';
  password: string = '';
  errorMessage: string = '';
  successMessage: string = '';
  isLoading: boolean = false;
  returnUrl: string = '/'; // Default homepage

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    // Retrieve returnUrl and banned parameters from URL
    this.route.queryParams.subscribe(params => {
      if (params['returnUrl']) {
        this.returnUrl = params['returnUrl'];
        console.log('ReturnURL belirlendi:', this.returnUrl);
      }
      if (params['banned'] === 'true') {
        this.errorMessage = 'Your account has been banned. Please contact support.';
      }
    });
  }

  login(): void {
    this.errorMessage = '';
    this.successMessage = '';
    this.isLoading = true;

    if (!this.email || !this.password) {
      this.errorMessage = 'Please enter both email and password';
      this.isLoading = false;
      return;
    }

    this.authService.login({ email: this.email, password: this.password }).subscribe({
      next: (response) => {
        this.authService.setToken(response.token);

        console.log('Login başarılı, token alındı');
        
        // Token içeriğini kontrol edelim
        const token = response.token;
        try {
          const parts = token.split('.');
          const payload = JSON.parse(atob(parts[1]));
          console.log('Token payload:', payload);
          console.log('userId:', payload.id || payload.userId);
        } catch (e) {
          console.error('Token decode hatası:', e);
        }

        if (!this.authService.isUserActive()) {
          this.errorMessage = 'Your account has been banned. Please contact support.';
          this.authService.logout();
          this.isLoading = false;
          return;
        }

        // Redirect to returnUrl or role-based URL
        console.log('Login başarılı, yönlendiriliyor:', this.returnUrl);
        this.router.navigateByUrl(this.returnUrl);

        this.isLoading = false;
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = err.error?.message || 'Login failed. Please try again.';
        console.error('Login error:', err);
      }
    });
  }

  resetForm(): void {
    this.email = '';
    this.password = '';
    this.errorMessage = '';
    this.successMessage = '';
    this.isLoading = false;
  }
}
