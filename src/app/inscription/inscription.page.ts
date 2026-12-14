import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { ToastController } from '@ionic/angular';
import { LoginService } from '../login.service';
import { ThemeService } from '../theme.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-inscription',
  templateUrl: './inscription.page.html',
  styleUrls: ['./inscription.page.scss'],
})
export class InscriptionPage implements OnInit, OnDestroy {
  firstName: string = '';
  lastName: string = '';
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

  async signUp() {
    if (!this.firstName.trim() || !this.lastName.trim() || !this.email.trim() || !this.password.trim()) {
      this.presentToast('Veuillez remplir tous les champs.', 'error');
      return;
    }

    if (this.password.length < 6) {
      this.presentToast('Le mot de passe doit comporter au moins 6 caractères.', 'error');
      return;
    }

    this.isLoading = true;
    try {
      const fullName = `${this.firstName.trim()} ${this.lastName.trim()}`;
      const registration = await this.loginService.PwdEmailAuthRegister(this.email.trim(), this.password, fullName);
      this.isLoading = false;
      const followUp = [
        !registration.profileSaved ? 'La synchronisation du profil sera réessayée depuis votre espace.' : '',
        !registration.verificationEmailSent ? 'L’email de vérification n’a pas pu être envoyé. Vous pourrez le renvoyer depuis votre profil.' : ''
      ].filter(Boolean).join(' ');
      this.presentToast(
        followUp || 'Compte créé avec succès ! Un email de confirmation vous a été envoyé.',
        followUp ? 'info' : 'success'
      );
      this.router.navigateByUrl('/tabs');
    } catch (error: any) {
      this.isLoading = false;
      console.error(error);
      let msg = 'Une erreur est survenue lors de l\'inscription.';
      if (error?.code === 'auth/email-already-in-use') msg = 'Cette adresse email est déjà utilisée.';
      if (error?.code === 'auth/invalid-email') msg = 'Format d\'email invalide.';
      if (error?.code === 'auth/weak-password') msg = 'Le mot de passe est trop faible.';
      this.presentToast(msg, 'error');
    }
  }

  async loginWithGoogle() {
    this.isGoogleLoading = true;
    try {
      const res = await this.loginService.GoogleAuthLogin();
      this.isGoogleLoading = false;
      if (res?.user) {
        this.presentToast('Compte Google connecté avec succès !', 'success');
        this.router.navigateByUrl('/tabs/tab1');
      }
    } catch (error: any) {
      this.isGoogleLoading = false;
      const message = this.loginService.getGoogleAuthErrorMessage(error);
      if (message) this.presentToast(message, 'error');
    }
  }

  private async presentToast(message: string, type: 'success' | 'error' | 'info' = 'info') {
    const toast = await this.toastController.create({
      message,
      duration: 3500,
      position: 'top',
      cssClass: type === 'success' ? 'custom-toast-success' : (type === 'error' ? 'custom-toast-error' : ''),
      buttons: [{ icon: 'close-outline', role: 'cancel' }]
    });
    await toast.present();
  }
}
