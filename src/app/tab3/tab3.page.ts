import { Component, OnInit, OnDestroy } from '@angular/core';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { LoginService } from '../login.service';
import { NavController, AlertController, ToastController } from '@ionic/angular';
import { Subscription } from 'rxjs';

import { ThemeService } from '../theme.service';
import { CartService } from '../cart.service';

@Component({
  selector: 'app-tab3',
  templateUrl: './tab3.page.html',
  styleUrls: ['./tab3.page.scss'],
})
export class Tab3Page implements OnInit, OnDestroy {
  user: any;
  name: string = 'Patient';
  email: string = 'patient@healthtest.com';
  photoURL: string | null = null;
  ordersCount: number = 0;
  isDarkTheme: boolean = false;
  cartItems: any[] = [];
  
  private authSub?: Subscription;
  private ordersSub?: Subscription;
  private themeSub?: Subscription;
  private cartSub?: Subscription;

  constructor(
    private afAuth: AngularFireAuth,
    private firestore: AngularFirestore,
    public loginService: LoginService,
    private navCtrl: NavController,
    private alertController: AlertController,
    private toastController: ToastController,
    public themeService: ThemeService,
    public cartService: CartService
  ) {}

  ngOnInit() {
    this.cartSub = this.cartService.cartItems$.subscribe(items => {
      this.cartItems = items;
    });

    this.authSub = this.afAuth.authState.subscribe(user => {
      if (user) {
        this.loginService.setUserData(user);
        const userData = JSON.parse(localStorage.getItem('user') || '{}');
        if (userData) {
          this.user = userData;
          this.name = userData.name || user.displayName || 'Patient';
          this.email = userData.email || user.email || 'patient@healthtest.com';
          this.photoURL = userData.photoURL || user.photoURL || null;
        }

        // Fetch orders count
        this.ordersSub?.unsubscribe();
        this.ordersSub = this.firestore.collection('orders', ref =>
          ref.where('uid', '==', user.uid)
        ).valueChanges().subscribe((orders: any[]) => {
          this.ordersCount = orders ? orders.length : 0;
        });
      }
    });
    this.themeSub = this.themeService.isDark$.subscribe(isDark => {
      this.isDarkTheme = isDark;
    });
  }

  ngOnDestroy() {
    this.authSub?.unsubscribe();
    this.ordersSub?.unsubscribe();
    this.themeSub?.unsubscribe();
    this.cartSub?.unsubscribe();
  }

  toggleTheme() {
    this.toggleDarkTheme();
  }

  toggleDarkTheme() {
    const isDark = this.themeService.toggleTheme();
    this.presentToast(isDark ? 'Mode sombre activé' : 'Mode clair activé', 'info');
  }

  openCart() {
    this.cartService.triggerOpenCart();
    this.navCtrl.navigateRoot('/tabs/tab1');
  }

  navigateToClientService() {
    this.navCtrl.navigateForward('/client-service');
  }

  navigateToAdd() {
    this.navCtrl.navigateForward('/add');
  }

  async showPrivacyPolicy() {
    const alert = await this.alertController.create({
      header: 'Confidentialité & RGPD',
      subHeader: 'Protection stricte de vos données médicales',
      message: 'HealthTest applique des protocoles de chiffrement conformes aux normes HDS (Hébergement de Données de Santé). Vos résultats et informations personnelles sont strictement confidentiels.',
      buttons: ['Compris']
    });
    await alert.present();
  }

  async confirmLogout() {
    const alert = await this.alertController.create({
      header: 'Se déconnecter ?',
      message: 'Voulez-vous vraiment quitter votre espace patient ?',
      buttons: [
        { text: 'Annuler', role: 'cancel' },
        { 
          text: 'Déconnexion', 
          role: 'destructive',
          handler: () => {
            this.logout();
          } 
        }
      ]
    });
    await alert.present();
  }

  logout() {
    this.loginService.SignOut().then(() => {
      this.navCtrl.navigateRoot('/login');
    });
  }

  private async presentToast(message: string, type: 'success' | 'error' | 'info' = 'info') {
    const toast = await this.toastController.create({
      message,
      duration: 2000,
      position: 'bottom',
      cssClass: type === 'success' ? 'custom-toast-success' : (type === 'error' ? 'custom-toast-error' : '')
    });
    await toast.present();
  }
}
