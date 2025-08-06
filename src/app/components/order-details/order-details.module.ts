import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { OrderDetailsComponent } from './order-details.component';

@NgModule({
  declarations: [
    OrderDetailsComponent
  ],
  imports: [
    CommonModule, // ngIf, ngFor, ngClass gibi direktifleri sağlar
    RouterModule
  ],
  exports: [
    OrderDetailsComponent
  ]
})
export class OrderDetailsModule { }