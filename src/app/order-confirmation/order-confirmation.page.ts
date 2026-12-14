import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Observable, catchError, map, of } from 'rxjs';
import { OrderService } from '../order.service';

@Component({ selector: 'app-order-confirmation', templateUrl: './order-confirmation.page.html', styleUrls: ['./order-confirmation.page.scss'] })
export class OrderConfirmationPage implements OnInit {
  order$?: Observable<any>;
  constructor(private route: ActivatedRoute, private orderService: OrderService) {}
  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    this.order$ = id
      ? this.orderService.getOrder(id).pipe(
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
