import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Observable, catchError, map, of, timeout } from 'rxjs';
import { OrderService } from '../order.service';

@Component({ selector: 'app-order-confirmation', templateUrl: './order-confirmation.page.html', styleUrls: ['./order-confirmation.page.scss'] })
export class OrderConfirmationPage implements OnInit {
  order$?: Observable<any>;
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
            console.error('Unable to load order confirmation:', error);
            return of({ __state: 'error' });
          })
        )
      : of({ __state: 'missing' });
  }
  formatDate(value?: string): string {
    if (!value) return 'À confirmer';
    const date = new Date(value.includes('T') ? value : `${value}T12:00:00`);
    return new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
  }
}
