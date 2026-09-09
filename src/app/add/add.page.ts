import { Component, OnInit, OnDestroy } from '@angular/core';
import { FirebaseService } from '../firebase.service';
import { ToastController, NavController } from '@ionic/angular';
import { ThemeService } from '../theme.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-add',
  templateUrl: './add.page.html',
  styleUrls: ['./add.page.scss'],
})
export class AddPage implements OnInit, OnDestroy {
  selectedSegment: 'test' | 'pack' = 'test';
  isSubmitting: boolean = false;
  isDarkTheme: boolean = false;
  private themeSub?: Subscription;

  test = {
    name: '',
    description: '',
    price: 0,
    time: ''
  };

  pack = {
    name: '',
    description: '',
    instruction: '',
    listTest: '',
    price: 0,
    time: ''
  };

  constructor(
    private firebaseService: FirebaseService,
    private toastController: ToastController,
    private navCtrl: NavController,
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

  onSegmentChange() {
  }

  async addTest() {
    if (!this.test.name.trim() || !this.test.price) {
      this.presentToast('Veuillez renseigner au moins le nom et le prix.', 'error');
      return;
    }

    this.isSubmitting = true;
    try {
      await this.firebaseService.addTest({
        name: this.test.name.trim(),
        description: this.test.description.trim(),
        price: Number(this.test.price),
        time: this.test.time.trim()
      });
      this.isSubmitting = false;
      this.presentToast('Examen médical publié avec succès !', 'success');
      this.test = { name: '', description: '', price: 0, time: '' };
    } catch (error) {
      this.isSubmitting = false;
      console.error(error);
      this.presentToast('Erreur lors de la publication de l\'examen.', 'error');
    }
  }

  async addPack() {
    if (!this.pack.name.trim() || !this.pack.price) {
      this.presentToast('Veuillez renseigner au moins le nom et le prix du pack.', 'error');
      return;
    }

    this.isSubmitting = true;
    try {
      await this.firebaseService.addPack({
        name: this.pack.name.trim(),
        description: this.pack.description.trim(),
        instruction: this.pack.instruction.trim(),
        listTest: this.pack.listTest.trim(),
        price: Number(this.pack.price),
        time: this.pack.time.trim()
      });
      this.isSubmitting = false;
      this.presentToast('Pack médical publié avec succès !', 'success');
      this.pack = { name: '', description: '', instruction: '', listTest: '', price: 0, time: '' };
    } catch (error) {
      this.isSubmitting = false;
      console.error(error);
      this.presentToast('Erreur lors de la publication du pack.', 'error');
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
