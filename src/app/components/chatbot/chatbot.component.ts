import {
  AfterViewChecked,
  Component,
  ElementRef,
  OnInit,
  ViewChild,
} from '@angular/core';
import { AiService, ChatResponse } from '../../services/ai.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MarkdownModule } from 'ngx-markdown';

interface Message {
  sender: 'user' | 'bot';
  text: string;
  suggestions?: string[];
  timestamp: Date;
}

@Component({
  selector: 'app-chatbot',
  standalone: true,
  imports: [CommonModule, FormsModule, MarkdownModule],
  templateUrl: './chatbot.component.html',
  styleUrls: ['./chatbot.component.scss'],
})
export class ChatbotComponent implements OnInit, AfterViewChecked {
  @ViewChild('scrollMe') private myScrollContainer!: ElementRef;

  isChatOpen = false;
  isLoading = false;
  userInput = '';
  messages: Message[] = [];
  copiedMessage: string | null = null;

  constructor(private aiService: AiService) { }

  ngOnInit(): void {
    this.initializeChat();
  }

  // YENİ: Başlangıç mesajını ve sıfırlama işlemini yönetmek için yeni bir metot
  private initializeChat(): void {
    this.messages = [{
      sender: 'bot',
      text: 'Merhaba! Size nasıl yardımcı olabilirim? Aşağıdaki konulardan birini seçebilir veya sorunuzu yazabilirsiniz.',
      suggestions: ['Üyelik gerekli mi?', 'Fiyatlandırma ve Stok', 'Ürün değişimi'],
      timestamp: new Date()
    }];
  }

  ngAfterViewChecked(): void {
    this.scrollToBottom();
  }

  toggleChat(): void {
    this.isChatOpen = !this.isChatOpen;
  }

  // YENİ: Sohbeti sıfırlamak için metot
  resetChat(): void {
    this.isLoading = false; // Devam eden bir istek varsa iptal et
    this.initializeChat(); // Sohbeti başlangıç durumuna getir
  }

  // --- YENİ METODLAR BURAYA ---

  /**
   * Textarea'nın yüksekliğini içeriğine göre otomatik olarak ayarlar.
   * @param textareaEl - Yüksekliği ayarlanacak olan textarea HTML elemanı.
   */
  autoResize(textareaEl: HTMLTextAreaElement): void {
    // Önce yüksekliği sıfırlayarak küçülmesini de sağlarız
    textareaEl.style.height = 'auto';
    // Yüksekliği, içeriğin scroll yüksekliğine göre ayarla
    textareaEl.style.height = `${textareaEl.scrollHeight}px`;
  }

  /**
   * Enter tuşuna basıldığında mesajı gönderir.
   * Shift + Enter kombinasyonu ise yeni bir satır oluşturur.
   * @param event - Klavye olayı.
   */
  onEnterPress(event: Event): void {
    // YENİ: Gelen 'Event'i, 'KeyboardEvent' olarak ele alacağımızı belirtiyoruz.
    const keyboardEvent = event as KeyboardEvent;

    // Eğer Shift tuşuna basılı değilse, normal 'Enter' mesajı gönderir.
    if (!keyboardEvent.shiftKey) {
      keyboardEvent.preventDefault(); // Enter'ın varsayılan yeni satır oluşturma davranışını engelle
      this.sendMessage();
    }
    // Shift tuşuna basılıysa, hiçbir şey yapma, textarea normal şekilde yeni bir satır eklesin.
  }

  // --- YENİ METODLAR SONU ---

  sendMessage(messageText?: string): void {
    const textToSend = messageText || this.userInput;
    if (!textToSend.trim()) {
      return;
    }

    this.messages.push({ sender: 'user', text: textToSend, timestamp: new Date() });
    this.userInput = '';
    this.isLoading = true;

    const lastBotMessage = [...this.messages]
      .reverse()
      .find((m: Message) => m.sender === 'bot');

    if (lastBotMessage && lastBotMessage.suggestions) {
      lastBotMessage.suggestions = [];
    }



    // --- DEĞİŞİKLİK BURADA BAŞLIYOR ---
    // Artık subscribe bloğu çok daha basit.
    this.aiService.invokeChat(textToSend).subscribe({
      next: (response: ChatResponse) => {
        // try-catch bloğuna ve JSON.parse'a gerek yok!
        // 'response' zaten temiz bir JSON nesnesi.
        this.messages.push({
          sender: 'bot',
          text: response.output,
          suggestions: response.suggestions || [],
          timestamp: new Date()
        });
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Chatbot error:', err);
        this.messages.push({
          sender: 'bot',
          text: 'Üzgünüm, bir hata oluştu. Lütfen daha sonra tekrar deneyin.',
          timestamp: new Date()
        });
        this.isLoading = false;
      },
    });
    // --- DEĞİŞİKLİK BURADA BİTİYOR ---




  }

  sendSuggestion(suggestion: string): void {
    this.sendMessage(suggestion);
  }

  copyMessage(text: string): void {
    navigator.clipboard.writeText(text).then(() => {
      this.copiedMessage = text;
      setTimeout(() => {
        if (this.copiedMessage === text) {
          this.copiedMessage = null;
        }
      }, 1500);
    });
  }

  private scrollToBottom(): void {
    try {
      if (this.myScrollContainer) {
        this.myScrollContainer.nativeElement.scrollTop =
          this.myScrollContainer.nativeElement.scrollHeight;
      }
    } catch (err) { }
  }
}