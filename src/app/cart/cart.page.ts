import { Component, OnDestroy, OnInit } from '@angular/core';
import { LocationService } from '../location.service';
import { NavController, ToastController } from '@ionic/angular';
import { Subscription } from 'rxjs';
import { CartService, DeliveryLocation } from '../cart.service';

@Component({ selector: 'app-cart', templateUrl: './cart.page.html', styleUrls: ['./cart.page.scss'] })
export class CartPage implements OnInit, OnDestroy {
  cartItems: any[] = [];
  deliveryLocation?: DeliveryLocation;
  manualAddress = '';
  isLocating = false;
  private cartSub?: Subscription;

  constructor(private cartService: CartService, private locationService: LocationService, private navCtrl: NavController, private toastController: ToastController) {}

  ngOnInit() {
    this.cartSub = this.cartService.cartItems$.subscribe(items => this.cartItems = items);
    this.deliveryLocation = this.cartService.getDeliveryLocation();
    this.manualAddress = this.deliveryLocation?.address || '';
  }

  ngOnDestroy() { this.cartSub?.unsubscribe(); }
  get total() { return this.cartService.calculateTotal(); }
  updateQuantity(item: any, quantity: number) { this.cartService.updateQuantity(item, quantity); }
  remove(item: any) { this.cartService.removeFromCart(item); }

  async detectLocation() {
    this.isLocating = true;
    try {
      this.deliveryLocation = await this.locationService.getCurrentPosition();
      this.manualAddress = this.deliveryLocation.address;
      this.cartService.setDeliveryLocation(this.deliveryLocation);
    } catch {
      await this.toast('La position GPS n’a pas pu être récupérée. Saisissez votre adresse.');
    } finally { this.isLocating = false; }
  }

  saveAddress() {
    const address = this.manualAddress.trim();
    if (!address) { this.toast('Saisissez l’adresse du prélèvement.'); return; }
    this.deliveryLocation = { address };
    this.cartService.setDeliveryLocation(this.deliveryLocation);
    this.toast('Adresse enregistrée.');
  }

  continueToBooking() {
    if (!this.cartItems.length) return;
    if (!this.deliveryLocation?.address) { this.toast('Ajoutez d’abord l’adresse du prélèvement.'); return; }
    this.navCtrl.navigateForward('/booking');
  }

  private async toast(message: string) {
    const toast = await this.toastController.create({ message, duration: 2200, position: 'bottom' });
    await toast.present();
  }
}
