import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { Observable, Subscription } from 'rxjs';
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
      if (this.packId) {
        this.packDetails$ = this.firestore.doc<any>(`packs/${this.packId}`).valueChanges();
      }
    });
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
            this.navCtrl.navigateRoot('/tabs/tab1');
          }
        }
      ]
    });
    await toast.present();
  }
}
