import { Component, OnInit, OnDestroy } from '@angular/core';
import { ToastController, AlertController } from '@ionic/angular';
import { ThemeService } from '../theme.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-client-service',
  templateUrl: './client-service.page.html',
  styleUrls: ['./client-service.page.scss'],
})
export class ClientServicePage implements OnInit, OnDestroy {
  faqSearch: string = '';
  isDarkTheme: boolean = false;
  private themeSub?: Subscription;

  constructor(
    private toastController: ToastController,
    private alertController: AlertController,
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

  contactWhatsApp() {
    window.open('https://wa.me/237600000000?text=Bonjour%2C%20je%20souhaite%20des%20informations%20sur%20mes%20analyses%20HealthTest', '_system');
  }

  callHotline() {
    window.open('tel:+237600000000', '_system');
  }

  emailSupport() {
    window.open('mailto:support@healthtest.com?subject=Assistance%20Patient%20HealthTest', '_system');
  }

  async openTicketModal() {
    const alert = await this.alertController.create({
      header: 'Poser une question médicale',
      inputs: [
        {
          name: 'subject',
          type: 'text',
          placeholder: 'Objet de votre demande'
        },
        {
          name: 'message',
          type: 'textarea',
          placeholder: 'Décrivez votre question ou problème...'
        }
      ],
      buttons: [
        { text: 'Annuler', role: 'cancel' },
        {
          text: 'Envoyer',
          handler: (data) => {
            if (data.subject && data.message) {
              this.presentToast('Votre message a été transmis à l\'équipe médicale. Réponse sous 2h.', 'success');
            } else {
              this.presentToast('Veuillez renseigner tous les champs.', 'error');
            }
          }
        }
      ]
    });
    await alert.present();
  }

  private async presentToast(message: string, type: 'success' | 'error' | 'info' = 'info') {
    const toast = await this.toastController.create({
      message,
      duration: 3000,
      position: 'bottom',
      cssClass: type === 'success' ? 'custom-toast-success' : (type === 'error' ? 'custom-toast-error' : '')
    });
    await toast.present();
  }
}
