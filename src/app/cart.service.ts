import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface DeliveryLocation {
  address: string;
  latitude?: number;
  longitude?: number;
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly storageKey = 'healthtest-cart';
  private readonly locationStorageKey = 'healthtest-delivery-location';
  private cartItemsSubject = new BehaviorSubject<any[]>(this.readCart());
  cartItems$: Observable<any[]> = this.cartItemsSubject.asObservable();
  private deliveryLocation?: DeliveryLocation = this.readDeliveryLocation();

  getItems(): any[] { return this.cartItemsSubject.getValue(); }

  addToCart(item: any): void {
    const current = this.getItems();
    const existing = current.find(cartItem => cartItem.id === item.id);
    const next = existing
      ? current.map(cartItem => cartItem.id === item.id ? { ...cartItem, quantity: cartItem.quantity + 1 } : cartItem)
      : [...current, { ...item, quantity: 1 }];
    this.publish(next);
  }

  updateQuantity(item: any, quantity: number): void {
    const next = this.getItems().map(cartItem => cartItem.id === item.id
      ? { ...cartItem, quantity: Math.max(1, Math.floor(quantity)) }
      : cartItem);
    this.publish(next);
  }

  removeFromCart(item: any): void { this.publish(this.getItems().filter(cartItem => cartItem.id !== item.id)); }

  calculateTotal(): number {
    return this.getItems().reduce((total, item) => total + (Number(item.price) || 0) * (Number(item.quantity) || 0), 0);
  }

  setDeliveryLocation(location: DeliveryLocation): void {
    this.deliveryLocation = location;
    try { localStorage.setItem(this.locationStorageKey, JSON.stringify(location)); } catch { /* Keep the active checkout usable if storage is unavailable. */ }
  }
  getDeliveryLocation(): DeliveryLocation | undefined { return this.deliveryLocation; }
  clearDeliveryLocation(): void {
    this.deliveryLocation = undefined;
    try { localStorage.removeItem(this.locationStorageKey); } catch { /* Ignore storage failures. */ }
  }

  clearCart(): void { this.publish([]); }

  private publish(items: any[]) {
    this.cartItemsSubject.next(items);
    try { localStorage.setItem(this.storageKey, JSON.stringify(items)); } catch { /* Keep the live cart usable if storage is unavailable. */ }
  }

  private readCart(): any[] {
    try {
      const saved = JSON.parse(localStorage.getItem(this.storageKey) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch { return []; }
  }

  private readDeliveryLocation(): DeliveryLocation | undefined {
    try {
      const location = JSON.parse(localStorage.getItem(this.locationStorageKey) || 'null');
      return location && typeof location.address === 'string' && location.address.trim()
        ? location
        : undefined;
    } catch { return undefined; }
  }
}
