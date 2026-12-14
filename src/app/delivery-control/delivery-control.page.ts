import { Component, OnDestroy, OnInit } from '@angular/core';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { ToastController } from '@ionic/angular';
import { Subscription, timeout } from 'rxjs';
import { OrderService } from '../order.service';

@Component({ selector: 'app-delivery-control', templateUrl: './delivery-control.page.html', styleUrls: ['./delivery-control.page.scss'] })
export class DeliveryControlPage implements OnInit, OnDestroy {
  orders: any[] = [];
  filteredOrders: any[] = [];
  selectedFilter = 'all';
  reportUrlDraft: Record<string, string> = {};
  isLoading = true;
  loadError = '';
  private ordersSub?: Subscription;
  private updating = new Set<string>();

  statuses = [
    { value: 'pending', label: 'Demande reçue' },
    { value: 'confirmed', label: 'Créneau confirmé' },
    { value: 'nurse_assigned', label: 'Infirmier affecté' },
    { value: 'on_the_way', label: 'En route' },
    { value: 'collected', label: 'Prélèvement réalisé' },
    { value: 'processing', label: 'Au laboratoire' },
    { value: 'result', label: 'Résultats disponibles' },
    { value: 'cancelled', label: 'Annulée' }
  ];

  constructor(private orderService: OrderService, private auth: AngularFireAuth, private toastController: ToastController) {}

  ngOnInit() {
    this.loadOrders();
  }

  ngOnDestroy() { this.ordersSub?.unsubscribe(); }

  retryOrders() { this.loadOrders(); }

  private loadOrders() {
    this.ordersSub?.unsubscribe();
    this.isLoading = true;
    this.loadError = '';
    this.ordersSub = this.orderService.getAllOrders().pipe(timeout({ first: 20000 })).subscribe({
      next: (orders: any[]) => {
        this.orders = orders.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
        this.orders.forEach(order => { if (order.id && !this.reportUrlDraft[order.id]) this.reportUrlDraft[order.id] = order.resultUrl || ''; });
        this.isLoading = false;
        this.applyFilter();
      },
      error: error => {
        console.error('Unable to load deliveries:', error);
        this.isLoading = false;
        this.loadError = error?.code === 'permission-denied' || error?.code === 'unauthenticated'
          ? 'Votre compte ne peut pas consulter le suivi des prélèvements.'
          : 'Les demandes n’ont pas pu être chargées. Vérifiez votre connexion puis réessayez.';
      }
    });
  }

  applyFilter() {
    this.filteredOrders = this.orders.filter(order => {
      if (this.selectedFilter === 'active') return !['result', 'cancelled'].includes(order.status);
      if (this.selectedFilter === 'result') return order.status === 'result';
      return true;
    });
  }

  editorStatus(status: string): string { return status === 'paid' ? 'nurse_assigned' : status; }
  statusLabel(status: string): string { return this.statuses.find(item => item.value === this.editorStatus(status))?.label || 'Demande reçue'; }
  isUpdating(id: string): boolean { return this.updating.has(id); }
  formatDate(value?: string): string {
    if (!value) return 'Date à confirmer';
    const date = new Date(value.includes('T') ? value : `${value}T12:00:00`);
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
  }

  async updateStatus(order: any, nextStatus: string) {
    if (!order.id || this.editorStatus(order.status) === nextStatus) return;
    const user = await this.auth.currentUser;
    if (!user) return;
    this.updating.add(order.id);
    try {
      await this.orderService.updateStatus(order.id, nextStatus, user.uid);
      await this.showToast('Le statut de la demande a été mis à jour.');
    } catch (error) {
      console.error('Unable to update delivery status:', error);
      await this.showToast('La mise à jour a échoué. Vérifiez votre accès administrateur.');
    } finally { this.updating.delete(order.id); }
  }

  async saveReportUrl(order: any) {
    const value = (this.reportUrlDraft[order.id] || '').trim();
    let url: URL;
    try { url = new URL(value); } catch { await this.showToast('Saisissez une adresse web valide pour le compte-rendu.'); return; }
    if (!['http:', 'https:'].includes(url.protocol)) { await this.showToast('Le lien doit commencer par https:// ou http://.'); return; }
    const user = await this.auth.currentUser;
    if (!user) return;
    this.updating.add(order.id);
    try { await this.orderService.updateReportUrl(order.id, url.toString(), user.uid); await this.showToast('Le lien du compte-rendu est enregistré.'); }
    catch (error) { console.error('Unable to save report URL:', error); await this.showToast('Le lien n’a pas pu être enregistré.'); }
    finally { this.updating.delete(order.id); }
  }

  private async showToast(message: string) { const toast = await this.toastController.create({ message, duration: 2300, position: 'bottom' }); await toast.present(); }
}
