import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import {
  HTTP_INTERCEPTORS,
  HttpClient,
  HttpClientModule,
} from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AuthInterceptor } from './services/auth.interceptor';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { NavbarComponent } from './components/navbar/navbar.component';
import { HomepageComponent } from './components/homepage/homepage.component';
import { ProductListComponent } from './components/product-list/product-list.component';
import { ProductCardComponent } from './components/product-card/product-card.component';
import { CartComponent } from './components/cart/cart.component';
import { LoginComponent } from './components/login/login.component';
import { RegisterComponent } from './components/register/register.component';
import { ProductAddComponent } from './components/product-add/product-add.component';
import { OrderHistoryComponent } from './components/order-history/order-history.component';
import { ToastComponent } from './components/toast/toast.component';
import { FavoritesComponent } from './pages/favorites/favorites.component';
import { CommonModule } from '@angular/common';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { ProductReviewComponent } from './pages/product-review/product-review.component';
import { CheckoutComponent } from './pages/checkout/checkout.component';
import { PaymentComponent } from './pages/payment/payment.component';
import { OrderRefundComponent } from './components/order-refund/order-refund.component';
import { OrderDetailsModule } from './components/order-details/order-details.module';
import { ChatbotComponent } from './components/chatbot/chatbot.component';
import { MatIconModule } from '@angular/material/icon';
import { MarkdownModule } from 'ngx-markdown';

@NgModule({
  declarations: [
    AppComponent,
    NavbarComponent,
    HomepageComponent,
    ProductListComponent,
    ProductCardComponent,
    CartComponent,
    LoginComponent,
    RegisterComponent,
    ProductAddComponent,
    OrderHistoryComponent,
    ToastComponent,
    FavoritesComponent,
    ProductReviewComponent,
    CheckoutComponent,
    PaymentComponent,
    OrderRefundComponent,
  ],
  imports: [
    BrowserModule,
    CommonModule,
    AppRoutingModule,
    HttpClientModule,
    FormsModule,
    ReactiveFormsModule,
    BrowserAnimationsModule,
    OrderDetailsModule,
    MatIconModule,
    MarkdownModule.forRoot(),
    ChatbotComponent,
  ],
  providers: [
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
