import { Component, OnInit } from '@angular/core';
import { NavController, ToastController } from '@ionic/angular';
import { LoginService } from '../login.service';

@Component({ selector: 'app-profile-edit', templateUrl: './profile-edit.page.html', styleUrls: ['./profile-edit.page.scss'] })
export class ProfileEditPage implements OnInit {
  name = '';
  email = '';
  isSaving = false;
  errorMessage = '';
  constructor(private loginService: LoginService, private navCtrl: NavController, private toastController: ToastController) {}
  ngOnInit() {
    try { const user = JSON.parse(localStorage.getItem('user') || '{}'); this.name = user.name || ''; this.email = user.email || ''; }
    catch { this.name = ''; }
  }

  async save() {
    const name = this.name.trim();
    if (!name) { this.errorMessage = 'Saisissez votre nom complet.'; return; }
    this.errorMessage = ''; this.isSaving = true;
    try {
      await this.loginService.updatePatientName(name);
      const toast = await this.toastController.create({ message: 'Vos informations ont été mises à jour.', duration: 2000, position: 'bottom', cssClass: 'custom-toast-success' });
      await toast.present();
      this.navCtrl.navigateBack('/tabs/tab3');
    } catch (error) {
      console.error('Profile update failed:', error);
      this.errorMessage = 'La mise à jour a échoué. Réessayez dans un instant.';
    } finally { this.isSaving = false; }
  }
}
