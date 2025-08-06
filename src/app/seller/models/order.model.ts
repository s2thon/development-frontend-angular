export interface SellerOrder {
  id: number;
  orderDate: string;
  status?: string;        // Ana durum alanı
  orderStatus?: string;   // Eski durum alanı (geriye uyumluluk için)
  customerEmail?: string;
  customerName?: string;
  customerPhone?: string;
  totalAmount: number;
  items?: SellerOrderItem[];
  itemCount?: number;
}

export interface SellerOrderItem {
  id?: number;
  productId: number;
  productName?: string;
  quantity: number;
  price: number;
  imageUrl?: string;
}
