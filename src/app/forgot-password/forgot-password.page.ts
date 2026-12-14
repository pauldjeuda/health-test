import { Component } from '@angular/core';
import { LoginService } from '../login.service';
import { ToastController } from '@ionic/angular';

@Component({ selector: 'app-forgot-password', templateUrl: './forgot-password.page.html', styleUrls: ['./forgot-password.page.scss'] })
export class ForgotPasswordPage {
  email = '';
  isLoading = false;
  isSent = false;
  errorMessage = '';

  constructor(private loginService: LoginService, private toastController: ToastController) {}

  async sendResetLink() {
    const email = this.email.trim();
    if (!email) { this.errorMessage = 'Renseignez l’adresse email de votre compte.'; return; }
    this.errorMessage = '';
    this.isLoading = true;
    try {
      await this.loginService.sendPasswordResetEmail(email);
      this.isSent = true;
    } catch (error: any) {
      this.errorMessage = error?.code === 'auth/user-not-found'
        ? 'Aucun compte ne correspond à cette adresse.'
        : 'Le lien n’a pas pu être envoyé. Vérifiez l’adresse et réessayez.';
    } finally { this.isLoading = false; }
  }

  async resend() { this.isSent = false; await this.sendResetLink(); }
}
