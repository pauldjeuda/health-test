import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private cartItemsSubject = new BehaviorSubject<any[]>([]);
  cartItems$: Observable<any[]> = this.cartItemsSubject.asObservable();

  private openCartSubject = new BehaviorSubject<boolean>(false);
  openCart$: Observable<boolean> = this.openCartSubject.asObservable();

  triggerOpenCart(): void {
    this.openCartSubject.next(true);
  }

  resetOpenCart(): void {
    this.openCartSubject.next(false);
  }

  getItems(): any[] {
    return this.cartItemsSubject.getValue();
  }

  addToCart(item: any): void {
    const cartItems = this.getItems();
    const existingItem = cartItems.find(cartItem => cartItem.id === item.id);
    if (existingItem) {
      this.cartItemsSubject.next(cartItems.map(cartItem =>
        cartItem.id === item.id
          ? { ...cartItem, quantity: cartItem.quantity + 1 }
          : cartItem
      ));
    } else {
      this.cartItemsSubject.next([...cartItems, { ...item, quantity: 1 }]);
    }
  }

  updateQuantity(item: any, quantity: number): void {
    const cartItems = this.getItems();
    this.cartItemsSubject.next(cartItems.map(cartItem =>
      cartItem.id === item.id
        ? { ...cartItem, quantity: Math.max(1, Math.floor(quantity)) }
        : cartItem
    ));
  }

  removeFromCart(item: any): void {
    const cartItems = this.getItems();
    this.cartItemsSubject.next(cartItems.filter(cartItem => cartItem.id !== item.id));
  }

  calculateTotal(): number {
    return this.getItems().reduce((total, cartItem) => total + (cartItem.price * cartItem.quantity), 0);
  }

  clearCart(): void {
    this.cartItemsSubject.next([]);
  }
}
