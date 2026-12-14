import { Component, OnInit, OnDestroy } from '@angular/core';
import { ToastController, AlertController } from '@ionic/angular';
import { ThemeService } from '../theme.service';
import { Subscription } from 'rxjs';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { AngularFirestore } from '@angular/fire/compat/firestore';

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
    private auth: AngularFireAuth,
    private firestore: AngularFirestore,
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
            if (!data.subject?.trim() || !data.message?.trim()) {
              this.presentToast('Veuillez renseigner tous les champs.', 'error');
              return false;
            }
            this.submitTicket(data);
            return true;
          }
        }
      ]
    });
    await alert.present();
  }

  private async submitTicket(data: { subject: string; message: string }) {
    const user = await this.auth.currentUser;
    if (!user) { this.presentToast('Reconnectez-vous pour envoyer votre demande.', 'error'); return; }
    try {
      await this.firestore.collection('supportTickets').add({
        uid: user.uid,
        email: user.email || '',
        subject: data.subject.trim(),
        message: data.message.trim(),
        status: 'open',
        createdAt: new Date().toISOString()
      });
      this.presentToast('Votre demande a été enregistrée. Notre équipe vous répondra par email.', 'success');
    } catch (error) {
      console.error('Support ticket could not be saved:', error);
      this.presentToast('La demande n’a pas pu être envoyée. Réessayez ou contactez-nous par téléphone.', 'error');
    }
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
