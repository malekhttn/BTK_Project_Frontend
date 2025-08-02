import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-qr-display',
  template: `
    <div class="qr-code-container">
      <img *ngIf="qrData" [src]="qrImageUrl" [alt]="'QR Code for ' + qrData" class="qr-image">
      <div *ngIf="!qrData" class="no-data-message">
        Aucune donnée QR code à afficher
      </div>
    </div>
  `,
  styles: [`
    .qr-code-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 20px;
    }
    .qr-image {
      width: 100%;
      max-width: 300px;
      height: auto;
      border: 1px solid #ddd;
      border-radius: 4px;
    }
    .no-data-message {
      color: #666;
      font-style: italic;
      margin-top: 10px;
    }
  `]
})
export class QrDisplayComponent {
  @Input() qrData: string = '';
  @Input() size: number = 200;

  get qrImageUrl(): string {
    return `https://api.qrserver.com/v1/create-qr-code/?size=${this.size}x${this.size}&data=${encodeURIComponent(this.qrData)}`;
  }
}