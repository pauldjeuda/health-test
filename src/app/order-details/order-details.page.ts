import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Observable, catchError, map, of, timeout } from 'rxjs';
import { OrderService } from '../order.service';

@Component({ selector: 'app-order-details', templateUrl: './order-details.page.html', styleUrls: ['./order-details.page.scss'] })
export class OrderDetailsPage implements OnInit {
  order$?: Observable<any>;
  stages = [
    { key: 'pending', label: 'Demande reçue', icon: 'receipt-outline' },
    { key: 'confirmed', label: 'Créneau confirmé', icon: 'calendar-outline' },
    { key: 'nurse_assigned', label: 'Infirmier affecté', icon: 'medkit-outline' },
    { key: 'on_the_way', label: 'En route', icon: 'navigate-outline' },
    { key: 'collected', label: 'Prélèvement réalisé', icon: 'flask-outline' },
    { key: 'processing', label: 'Au laboratoire', icon: 'beaker-outline' },
    { key: 'result', label: 'Résultats disponibles', icon: 'document-text-outline' }
  ];

  constructor(private route: ActivatedRoute, private orderService: OrderService) {}
  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    this.loadOrder(id);
  }

  retryOrder() { this.loadOrder(this.route.snapshot.paramMap.get('id')); }

  private loadOrder(id: string | null) {
    this.order$ = id
      ? this.orderService.getOrder(id).pipe(
          timeout({ first: 20000 }),
          map(order => order ? order : { __state: 'missing' }),
          catchError(error => {
            console.error('Unable to load order details:', error);
            return of({ __state: 'error' });
          })
        )
      : of({ __state: 'missing' });
  }

  statusIndex(status: string): number {
    const normalized = status === 'paid' ? 'nurse_assigned' : status;
    return this.stages.findIndex(stage => stage.key === normalized);
  }

  statusLabel(status: string): string {
    if (status === 'cancelled') return 'Demande annulée';
    const index = this.statusIndex(status);
    return index >= 0 ? this.stages[index].label : 'Demande reçue';
  }

  getReportUrl(order: any): string | null { return order?.resultUrl || order?.reportUrl || order?.pdfUrl || null; }

  formatDate(value?: string): string {
    if (!value) return 'À confirmer';
    const date = new Date(value.includes('T') ? value : `${value}T12:00:00`);
    return new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
  }

  formatHistoryDate(value?: string): string {
    if (!value) return '';
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(value));
  }
}
