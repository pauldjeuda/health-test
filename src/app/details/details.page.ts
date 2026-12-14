import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { Observable, Subscription, catchError, map, of, timeout } from 'rxjs';
import { CartService } from '../cart.service';
import { ToastController, NavController } from '@ionic/angular';
import { ThemeService } from '../theme.service';

@Component({
  selector: 'app-details',
  templateUrl: './details.page.html',
  styleUrls: ['./details.page.scss'],
})
export class DetailsPage implements OnInit, OnDestroy {
  itemId: string | null = null;
  itemDetails$: Observable<any> | undefined;
  isDarkTheme: boolean = false;
  private paramsSub?: Subscription;
  private themeSub?: Subscription;

  constructor(
    private route: ActivatedRoute,
    private firestore: AngularFirestore,
    private cartService: CartService,
    private toastController: ToastController,
    private navCtrl: NavController,
    public themeService: ThemeService
  ) {}

  ngOnInit() {
    this.themeSub = this.themeService.isDark$.subscribe(isDark => {
      this.isDarkTheme = isDark;
    });

    this.paramsSub = this.route.paramMap.subscribe(params => {
      this.itemId = params.get('id');
      this.loadItemDetails();
    });
  }

  retryDetails() { this.loadItemDetails(); }

  private loadItemDetails() {
    this.itemDetails$ = this.itemId
      ? this.firestore.doc<any>(`tests/${this.itemId}`).valueChanges().pipe(
          timeout({ first: 20000 }),
          map(item => item ? item : { __state: 'missing' }),
          catchError(error => {
            console.error('Unable to load test details:', error);
            return of({ __state: 'error' });
          })
        )
      : of({ __state: 'missing' });
  }

  ngOnDestroy() {
    this.paramsSub?.unsubscribe();
    this.themeSub?.unsubscribe();
  }

  toggleTheme() {
    this.themeService.toggleTheme();
  }

  async addToCart(item: any) {
    const itemToSave = {
      ...item,
      id: this.itemId || item.id
    };
    this.cartService.addToCart(itemToSave);
    const toast = await this.toastController.create({
      message: `"${item.name}" ajouté à votre panier`,
      duration: 2500,
      position: 'bottom',
      cssClass: 'custom-toast-success',
      buttons: [
        {
          text: 'Voir le panier',
          handler: () => {
            this.navCtrl.navigateRoot('/cart');
          }
        }
      ]
    });
    await toast.present();
  }
}
