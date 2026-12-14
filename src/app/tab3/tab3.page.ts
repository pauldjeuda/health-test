import { Component, OnInit, OnDestroy } from '@angular/core';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { LoginService } from '../login.service';
import { NavController, AlertController, ToastController } from '@ionic/angular';
import { Subscription } from 'rxjs';

import { ThemeService } from '../theme.service';
import { CartService } from '../cart.service';
import { AppRelease, AppUpdateService, ReleaseCheck } from '../app-update.service';
import { PluginListenerHandle } from '@capacitor/core';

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
  emailVerified = false;
  ordersCount: number = 0;
  isDarkTheme: boolean = false;
  isAdmin = false;
  cartItems: any[] = [];
  appVersion = '1.0.0';
  checkingForUpdate = false;
  installingUpdate = false;
  updateProgress = 0;
  updateMessage = '';
  updateError = '';
  releaseCheck?: ReleaseCheck;
  private updateProgressListener?: PluginListenerHandle;
  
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
    public cartService: CartService,
    private appUpdateService: AppUpdateService
  ) {}

  ngOnInit() {
    this.appUpdateService.getCurrentVersion().then(version => this.appVersion = version);
    this.appUpdateService.addDownloadProgressListener(percent => this.updateProgress = percent)
      .then(listener => this.updateProgressListener = listener || undefined);
    this.cartSub = this.cartService.cartItems$.subscribe(items => {
      this.cartItems = items;
    });

    this.authSub = this.afAuth.authState.subscribe(user => {
      if (user) {
        this.emailVerified = !!user.emailVerified;
        user.reload().then(() => this.emailVerified = !!user.emailVerified).catch(error => {
          console.warn('Unable to refresh email verification status:', error);
        });
        user.getIdTokenResult(true).then(token => this.isAdmin = token.claims['admin'] === true).catch(() => this.isAdmin = false);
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
      } else {
        this.isAdmin = false;
        this.emailVerified = false;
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
    this.updateProgressListener?.remove();
  }

  toggleTheme() {
    this.toggleDarkTheme();
  }

  toggleDarkTheme() {
    const isDark = this.themeService.toggleTheme();
    this.presentToast(isDark ? 'Mode sombre activé' : 'Mode clair activé', 'info');
  }

  openCart() {
    this.navCtrl.navigateForward('/cart');
  }

  navigateToClientService() {
    this.navCtrl.navigateForward('/client-service');
  }

  navigateToProfileEdit() {
    this.navCtrl.navigateForward('/profile-edit');
  }

  navigateToAdd() {
    this.navCtrl.navigateForward('/add');
  }

  navigateToDeliveryControl() {
    this.navCtrl.navigateForward('/delivery-control');
  }

  async checkForUpdates() {
    this.checkingForUpdate = true;
    this.updateMessage = '';
    this.updateError = '';
    this.releaseCheck = undefined;
    try {
      this.releaseCheck = await this.appUpdateService.checkForUpdates();
      this.appVersion = this.releaseCheck.currentVersion;
      this.updateMessage = this.releaseCheck.updateAvailable
        ? `La version ${this.releaseCheck.latestVersion} est disponible.`
        : `Votre application est à jour (${this.appVersion}).`;
      if (this.releaseCheck.updateAvailable && !this.releaseCheck.release.apkUrl) {
        this.updateError = 'Cette release ne contient pas d’APK signé compatible avec la mise à jour intégrée. Une clé de signature stable est nécessaire.';
      }
    } catch (error: any) {
      this.updateError = error?.message || 'Impossible de vérifier les mises à jour.';
    } finally {
      this.checkingForUpdate = false;
    }
  }

  async resendVerificationEmail() {
    try {
      await this.loginService.SendVerificationMail();
      await this.presentToast('Un nouvel email de vérification vient de vous être envoyé.', 'success');
    } catch (error) {
      console.error('Unable to resend email verification:', error);
      await this.presentToast('L’email n’a pas pu être envoyé. Vérifiez votre connexion puis réessayez.', 'error');
    }
  }

  async installUpdate() {
    if (!this.releaseCheck?.release) return;
    this.installingUpdate = true;
    this.updateProgress = 0;
    this.updateError = '';
    this.updateMessage = 'Téléchargement de la mise à jour…';
    try {
      await this.appUpdateService.downloadAndInstall(this.releaseCheck.release);
      this.updateMessage = 'Téléchargement terminé. Confirmez l’installation dans la fenêtre Android.';
    } catch (error: any) {
      this.updateError = error?.message || 'Le téléchargement ou l’installation a échoué.';
    } finally {
      this.installingUpdate = false;
    }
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
