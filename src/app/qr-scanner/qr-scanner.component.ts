import { Component, EventEmitter, Output, OnDestroy, Input } from '@angular/core';
import jsQR from 'jsqr';

@Component({
  selector: 'app-qr-scanner',
  templateUrl: './qr-scanner.component.html',
  styleUrls: ['./qr-scanner.component.css']
})
export class QrScannerComponent implements OnDestroy {
  @Output() qrScanned = new EventEmitter<string>();
  @Input() isActive = true;
  
  private videoElement?: HTMLVideoElement;
  private canvasElement?: HTMLCanvasElement;
  private canvasContext?: CanvasRenderingContext2D;
  private animationFrameId?: number;

  async ngAfterViewInit(): Promise<void> {
    if (this.isActive) {
      await this.startScan();
    }
  }

  async startScan(): Promise<void> {
    try {
      this.videoElement = document.createElement('video');
      this.canvasElement = document.createElement('canvas');
      this.canvasContext = this.canvasElement.getContext('2d') || undefined;

      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      
      this.videoElement.srcObject = stream;
      this.videoElement.setAttribute('playsinline', 'true');
      await this.videoElement.play();
      
      this.scan();
    } catch (err) {
      console.error('Error accessing camera:', err);
      this.qrScanned.emit('CAMERA_ERROR');
    }
  }

  private scan(): void {
    if (!this.videoElement || !this.canvasElement || !this.canvasContext || !this.isActive) {
      return;
    }

    if (this.videoElement.readyState === this.videoElement.HAVE_ENOUGH_DATA) {
      this.canvasElement.height = this.videoElement.videoHeight;
      this.canvasElement.width = this.videoElement.videoWidth;
      
      this.canvasContext.drawImage(
        this.videoElement,
        0, 
        0,
        this.canvasElement.width,
        this.canvasElement.height
      );

      const imageData = this.canvasContext.getImageData(
        0,
        0,
        this.canvasElement.width,
        this.canvasElement.height
      );

      const code = jsQR(
        imageData.data,
        imageData.width,
        imageData.height,
        { inversionAttempts: 'dontInvert' }
      );

      if (code) {
        this.qrScanned.emit(code.data);
        this.stopScan();
        return;
      }
    }

    this.animationFrameId = requestAnimationFrame(() => this.scan());
  }

  stopScan(): void {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
    if (this.videoElement?.srcObject) {
      (this.videoElement.srcObject as MediaStream).getTracks().forEach(track => track.stop());
    }
  }

  ngOnDestroy(): void {
    this.stopScan();
  }
}