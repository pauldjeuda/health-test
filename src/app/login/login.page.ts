import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { ToastController, LoadingController } from '@ionic/angular';
import { LoginService } from '../login.service';
import { ThemeService } from '../theme.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
})
export class LoginPage implements OnInit, OnDestroy {
  email: string = '';
  password: string = '';
  showPassword: boolean = false;
  isLoading: boolean = false;
  isGoogleLoading: boolean = false;
  isDarkTheme: boolean = false;
  private themeSub?: Subscription;

  constructor(
    private loginService: LoginService,
    private router: Router,
    private toastController: ToastController,
    private loadingCtrl: LoadingController,
    public themeService: ThemeService
  ) { }

  ngOnInit() {
    this.themeSub = this.themeService.isDark$.subscribe(isDark => {
      this.isDarkTheme = isDark;
    });
  }

  ngOnDestroy() {
    this.themeSub?.unsubscribe();
  }

  toggleTheme() {
    this.themeService.toggleTheme();
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  async loginWithCredentials() {
    if (!this.email.trim() || !this.password.trim()) {
      this.presentToast('Veuillez renseigner votre email et mot de passe.', 'error');
      return;
    }

    this.isLoading = true;
    try {
      await this.loginService.PwdEmailAuthLogin(this.email.trim(), this.password);
      this.isLoading = false;
      this.presentToast('Connexion réussie !', 'success');
      this.blurActiveElement();
      this.router.navigateByUrl('/tabs/tab1');
    } catch (error: any) {
      this.isLoading = false;
      let msg = 'Identifiants invalides. Vérifiez votre email et mot de passe.';
      if (error?.code === 'auth/user-not-found') msg = 'Aucun compte trouvé avec cet email.';
      if (error?.code === 'auth/wrong-password') msg = 'Mot de passe incorrect.';
      if (error?.code === 'auth/invalid-email') msg = 'Adresse email invalide.';
      this.presentToast(msg, 'error');
    }
  }

  async loginWithGoogle() {
    this.isGoogleLoading = true;
    try {
      const res = await this.loginService.GoogleAuthLogin();
      this.isGoogleLoading = false;
      if (res?.user) {
        this.presentToast('Connexion Google réussie !', 'success');
        this.blurActiveElement();
        this.router.navigateByUrl('/tabs/tab1');
      }
      // If res is null, user cancelled the popup — do nothing
    } catch (error: any) {
      this.isGoogleLoading = false;
      console.error('Google login error:', error);
      this.presentToast('Connexion Google impossible. Veuillez réessayer.', 'error');
    }
  }

  private async presentToast(message: string, type: 'success' | 'error' | 'info' = 'info') {
    const toast = await this.toastController.create({
      message,
      duration: 3200,
      position: 'top',
      cssClass: type === 'success' ? 'custom-toast-success' : (type === 'error' ? 'custom-toast-error' : ''),
      buttons: [{ icon: 'close-outline', role: 'cancel' }]
    });
    await toast.present();
  }

  private blurActiveElement(): void {
    const activeElement = document.activeElement;
    if (activeElement instanceof HTMLElement) {
      activeElement.blur();
    }
  }
}