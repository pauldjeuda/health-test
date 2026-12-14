import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { Observable, Subscription, catchError, map, of, timeout } from 'rxjs';
import { CartService } from '../cart.service';
import { ToastController, NavController } from '@ionic/angular';
import { ThemeService } from '../theme.service';

@Component({
  selector: 'app-details-pack',
  templateUrl: './details-pack.page.html',
  styleUrls: ['./details-pack.page.scss'],
})
export class DetailsPackPage implements OnInit, OnDestroy {
  packId: string | null = null;
  packDetails$: Observable<any> | undefined;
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
      this.packId = params.get('id');
      this.loadPackDetails();
    });
  }

  retryDetails() { this.loadPackDetails(); }

  private loadPackDetails() {
    this.packDetails$ = this.packId
      ? this.firestore.doc<any>(`packs/${this.packId}`).valueChanges().pipe(
          timeout({ first: 20000 }),
          map(pack => pack ? pack : { __state: 'missing' }),
          catchError(error => {
            console.error('Unable to load pack details:', error);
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

  async addToCart(pack: any) {
    const packToSave = {
      ...pack,
      id: this.packId || pack.id
    };
    this.cartService.addToCart(packToSave);
    const toast = await this.toastController.create({
      message: `Pack "${pack.name}" ajouté au panier`,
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
