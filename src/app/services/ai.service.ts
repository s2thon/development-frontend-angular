import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators'; // map operatörünü import ediyoruz

// FastAPI'den dönen yanıtın yapısını varsayıyoruz.
// Genellikle {"output": "...", "metadata": ...} gibi bir yapı olur.
// Eğer farklıysa burayı ona göre güncelleyin.
export interface ChatResponse {
  output: string;
  suggestions?: string[]; // Component'te kullandığınız için bunu da ekleyelim
  // Gerekirse diğer alanlar eklenebilir.
}

export interface AiDescriptionResponse {
  description: string; // Backend'in nasıl bir JSON döndürdüğüne göre ayarlayın
}

export interface AiPreviewImageResponse {
  message: string;
  image_data_url: string; // Anahtar adı 'image_data_url'
}

export interface AiSaveImageResponse {
  message: string;
  image_url: string; // Anahtar adı 'image_url'
}

export interface AiPriceAnalysisResponse {
  product_name: string;
  your_price: number;
  status: 'ÇOK YÜKSEK' | 'YÜKSEK' | 'İDEAL' | 'ÇOK DÜŞÜK' | string; // string ekleyerek esneklik sağlıyoruz
  competitor_analysis: {
    avg_competitor_price: number;
    min_competitor_price: number;
    competitor_count: number;
  };
  recommended_price: number;
  message: string;
  error?: string; // Hata durumunda bu alan gelebilir
}

@Injectable({
  providedIn: 'root',
})
export class AiService {
  private apiUrl = '/api/ai'; // proxy.conf.json sayesinde bu çalışacak

  constructor(private http: HttpClient) {}

  /**
   * Sohbet endpoint'ine istek gönderir.
   * @param userInput Kullanıcının yazdığı mesaj.
   * @returns FastAPI'den gelen yanıtı içeren bir Observable.
   */
  invokeChat(userInput: string): Observable<ChatResponse> {
    // Backend'in beklediği body formatı: {"input": "kullanıcının mesajı"}
    // Bu format, LangChain'de RunnableWithMessageHistory gibi zincirlerle uyumludur.
    // Eğer FastAPI'deki beklenti farklıysa bu body'yi ona göre değiştirin.
    const body = { message: userInput };

    // Gelen yanıtın string olduğunu ve JSON.parse gerektirebileceğini unutma.
    // Spring Controller'dan gelen ResponseEntity<String> olduğu için,
    // FastAPI'nin JSON yanıtı bir string içinde gelecektir.
    // Şimdilik any olarak alıp component içinde işleyeceğiz.
    return this.http
      .post(`${this.apiUrl}/chat-invoke`, body, { responseType: 'text' })
      .pipe(
        // 2. Gelen metin yanıtını (textResponse) alıp işliyoruz.
        map((textResponse) => {
          // 3. Gelen string'i JSON.parse ile gerçek bir JavaScript nesnesine çeviriyoruz.
          const parsedResponse: ChatResponse = JSON.parse(textResponse);
          return parsedResponse;
        })
      );
  }

  /**
   * Ürün adı ve kategorisine göre yapay zeka destekli bir açıklama oluşturur.
   * @param productName Ürün adı.
   * @param category Ürünün kategorisi.
   */
  generateDescription(
    productName: string,
    category: string
  ): Observable<string> {
    // Backend'in beklediği body: { title: "...", category: "..." }
    const body = { title: productName, category: category };

    // Backend bir JSON nesnesi döndürüyor, bu yüzden 'description' alanını ayıklıyoruz.
    return this.http
      .post<AiDescriptionResponse>(`${this.apiUrl}/generate-description`, body)
      .pipe(map((response) => response.description));
  }

  /**
   * Verilen ürün adına göre bir ürün görseli önizlemesi oluşturur.
   * @param productName Görseli oluşturmak için ürün adı.
   */
  previewImage(productName: string): Observable<string> {
    // Backend'in beklediği body: { product_name: "..." }
    const body = { product_name: productName };

    // Backend bir JSON nesnesi döndürüyor, bu yüzden 'image_data_url' alanını ayıklıyoruz.
    return this.http
      .post<AiPreviewImageResponse>(`${this.apiUrl}/preview-image`, body)
      .pipe(
        map((response) => response.image_data_url) // Bu bize tam "data:image/png;base64,..." stringini verecek
      );
  }

  /**
   * Base64 formatındaki görseli sunucuya gönderir ve kalıcı URL'i alır.
   * Backend filename'i kendi oluşturur, göndermemize gerek YOK.
   * @param base64DataUrl Kaydedilecek görselin tam base64 data URL'i.
   */
  saveImage(base64DataUrl: string): Observable<AiSaveImageResponse> {
    // Backend'in beklediği body: { base64_data_url: "..." }
    const body = { base64_data_url: base64DataUrl };
    return this.http.post<AiSaveImageResponse>(
      `${this.apiUrl}/save-image`,
      body
    );
  }

  /**
   * Ürün adı ve fiyata göre piyasa analizi yapar.
   * @param productName Analiz edilecek ürünün adı.
   * @param price Kullanıcının girdiği fiyat.
   */
  analyzePrice(
    productName: string,
    price: number
  ): Observable<AiPriceAnalysisResponse> {
    // Backend'in beklediği body { product_name: "...", price: ... }
    const body = {
      product_name: productName,
      price: price,
    };
    // Servis çağrısı aynı kalıyor, sadece beklenen yanıt tipi güncellendi.
    return this.http.post<AiPriceAnalysisResponse>(
      `${this.apiUrl}/analyze-price`,
      body
    );
  }
}
