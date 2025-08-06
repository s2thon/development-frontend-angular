export interface RefundRequest {
  orderId: number;
  orderItemId: number;
  userId: number;
  reason: string;
}

export interface Refund {
  id: number;
  orderId: number;
  orderItemId: number;
  productName: string;
  amount: number;
  reason: string;
  status: string;
  requestDate: string;
  processDate?: string;
  adminNote?: string;
  userName: string;
}