import { Component, Input, Output, EventEmitter } from '@angular/core';
import { Client } from '../models/client.model';

@Component({
  selector: 'app-client-form',
  templateUrl: './client-form.component.html',
  styleUrls: ['./client-form.component.css']
})
export class ClientFormComponent {
// In client-form.component.ts
@Input() 
set client(value: Client) {
  this._client = value ? new Client(value) : new Client();
}
get client(): Client {
  return this._client;
}
private _client: Client = new Client();

  @Output() submit = new EventEmitter<Client>();
  @Output() cancel = new EventEmitter<void>();

  onSubmit(): void {
    this.submit.emit(this.client);
  }

  onCancel(): void {
    this.cancel.emit();
  }
}