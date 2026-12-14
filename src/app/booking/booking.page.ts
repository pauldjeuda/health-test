import { Component, OnInit } from '@angular/core';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { NavController, ToastController } from '@ionic/angular';
import { CartService } from '../cart.service';
import { OrderService } from '../order.service';

interface BookingDay { value: string; date: Date; label: string; short: string; }

@Component({ selector: 'app-booking', templateUrl: './booking.page.html', styleUrls: ['./booking.page.scss'] })
export class BookingPage implements OnInit {
  days: BookingDay[] = [];
  timeSlots = ['07:00 – 09:00', '09:00 – 11:00', '11:00 – 13:00', '14:00 – 16:00'];
  selectedDate = '';
  selectedTime = '';
  cartItems: any[] = [];
  isSubmitting = false;

  constructor(public cartService: CartService, private orderService: OrderService, private auth: AngularFireAuth, private navCtrl: NavController, private toastController: ToastController) {}

  ngOnInit() {
    this.cartItems = this.cartService.getItems();
    if (!this.cartItems.length || !this.cartService.getDeliveryLocation()?.address) { this.navCtrl.navigateRoot('/cart'); return; }
    this.days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(); date.setHours(0, 0, 0, 0); date.setDate(date.getDate() + index);
      const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      return { value, date, label: new Intl.DateTimeFormat('fr-FR', { weekday: 'long' }).format(date), short: new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short' }).format(date) };
    });
    this.selectedDate = this.days[1]?.value || this.days[0]?.value || '';
  }

  get total() { return this.cartService.calculateTotal(); }

  async submitRequest() {
    if (!this.selectedDate || !this.selectedTime || !this.cartItems.length) return;
    const user = await this.auth.currentUser;
    if (!user) { this.showToast('Votre session a expiré. Reconnectez-vous pour continuer.'); this.navCtrl.navigateRoot('/login'); return; }
    this.isSubmitting = true;
    const createdAt = new Date().toISOString();
    const order = {
      uid: user.uid,
      items: this.cartItems,
      totalCost: this.total,
      date: createdAt,
      status: 'pending',
      statusUpdatedAt: createdAt,
      statusHistory: [{ status: 'pending', changedAt: createdAt, changedBy: user.uid }],
      deliveryLocation: this.cartService.getDeliveryLocation(),
      requestedDate: this.selectedDate,
      requestedTime: this.selectedTime
    };
    try {
      const ref = await this.orderService.addOrder(order);
      this.cartService.clearCart(); this.cartService.clearDeliveryLocation();
      await this.navCtrl.navigateRoot(`/order-confirmation/${ref.id}`);
    } catch (error) {
      console.error('Order request failed:', error);
      this.showToast('La demande n’a pas pu être enregistrée. Réessayez dans un instant.');
    } finally { this.isSubmitting = false; }
  }

  private async showToast(message: string) { const toast = await this.toastController.create({ message, duration: 2500, position: 'bottom' }); await toast.present(); }
}
