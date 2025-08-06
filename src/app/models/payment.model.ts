export interface PaymentMethod {
  id: string;
  type: string;
  card: {
    brand: string;
    exp_month: number;
    exp_year: number;
    last4: string;
  };
}