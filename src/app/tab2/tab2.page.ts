import { Component, OnInit, OnDestroy } from '@angular/core';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { Subscription, timeout } from 'rxjs';
import { AlertController, ToastController, NavController } from '@ionic/angular';
import { ThemeService } from '../theme.service';
import { CartService } from '../cart.service';

@Component({
  selector: 'app-tab2',
  templateUrl: './tab2.page.html',
  styleUrls: ['./tab2.page.scss']
})
export class Tab2Page implements OnInit, OnDestroy {
  tests: any[] = [];
  filteredTests: any[] = [];
  selectedSegment: string = 'all';
  isLoading = true;
  loadError = '';
  isDarkTheme: boolean = false;
  cartItems: any[] = [];

  private ordersSub?: Subscription;
  private authSub?: Subscription;
  private themeSub?: Subscription;
  private cartSub?: Subscription;
  currentUid: string | null = null;

  constructor(
    private firestore: AngularFirestore,
    private auth: AngularFireAuth,
    private alertController: AlertController,
    private toastController: ToastController,
    private navCtrl: NavController,
    public themeService: ThemeService,
    public cartService: CartService
  ) {}

  ngOnInit() {
    this.themeSub = this.themeService.isDark$.subscribe(isDark => {
      this.isDarkTheme = isDark;
    });

    this.cartSub = this.cartService.cartItems$.subscribe(items => {
      this.cartItems = items;
    });
    this.authSub = this.auth.authState.subscribe({
      next: user => {
        this.ordersSub?.unsubscribe();
        if (!user) {
          this.currentUid = null;
          this.tests = [];
          this.isLoading = false;
          this.loadError = '';
          this.filterTests(this.selectedSegment);
          return;
        }
        this.currentUid = user.uid;
        this.loadOrders(user.uid);
      },
      error: error => {
        console.error('Unable to resolve current user for order history:', error);
        this.currentUid = null;
        this.isLoading = false;
        this.loadError = 'Votre session n’a pas pu être vérifiée. Reconnectez-vous puis réessayez.';
      }
    });
  }

  ngOnDestroy() {
    this.ordersSub?.unsubscribe();
    this.authSub?.unsubscribe();
    this.themeSub?.unsubscribe();
    this.cartSub?.unsubscribe();
  }

  toggleTheme() {
    const isDark = this.themeService.toggleTheme();
    this.presentToast(isDark ? 'Mode sombre activé' : 'Mode clair activé', 'info');
  }

  openCart() {
    this.navCtrl.navigateForward('/cart');
  }

  filterTests(status: string) {
    this.selectedSegment = status;
    if (status === 'all') {
      this.filteredTests = this.tests;
    } else if (status === 'active') {
      this.filteredTests = this.tests.filter(test => !['result', 'cancelled'].includes(test.status));
    } else {
      this.filteredTests = this.tests.filter(test => test.status === status);
    }
  }

  retryOrders() {
    if (this.currentUid) this.loadOrders(this.currentUid);
  }

  private loadOrders(uid: string) {
    this.ordersSub?.unsubscribe();
    this.isLoading = true;
    this.loadError = '';
    this.ordersSub = this.firestore.collection('orders', ref => ref.where('uid', '==', uid))
      .valueChanges({ idField: 'id' }).pipe(timeout({ first: 20000 })).subscribe({
        next: (data: any[]) => {
          this.tests = [...data].sort((a: any, b: any) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
          this.isLoading = false;
          this.filterTests(this.selectedSegment);
        },
        error: error => {
          console.error('Unable to load order history:', error);
          this.tests = [];
          this.filteredTests = [];
          this.isLoading = false;
          this.loadError = error?.code === 'unauthenticated'
            ? 'Votre session n’est plus reconnue. Reconnectez-vous puis réessayez.'
            : error?.code === 'permission-denied'
              ? 'Firebase refuse l’accès à vos commandes. Vérifiez votre connexion, les règles Firestore et le champ uid des demandes.'
              : 'Vos commandes ne peuvent pas être chargées pour le moment. Vérifiez votre connexion puis réessayez.';
        }
      });
  }

  openOrder(test: any) {
    if (test?.id) this.navCtrl.navigateForward(`/order/${test.id}`);
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'result': return 'badge-green';
      case 'paid': return 'badge-blue';
      case 'pending': return 'badge-amber';
      case 'cancelled': return 'badge-rose';
      default: return 'badge-teal';
    }
  }

  getStatusTitle(status: string): string {
    switch (status) {
      case 'pending': return 'Prélèvement en attente';
      case 'confirmed': return 'Créneau confirmé';
      case 'nurse_assigned': return 'Infirmier affecté';
      case 'on_the_way': return 'Infirmier en route';
      case 'collected': return 'Prélèvement effectué';
      case 'paid': return 'Infirmier assigné';
      case 'processing': return 'Analyses au laboratoire';
      case 'result': return 'Résultats certifiés disponibles';
      case 'cancelled': return 'Demande annulée';
      default: return 'Commande enregistrée';
    }
  }

  getStatusStep(status: string): number {
    switch (status) {
      case 'pending': return 1;
      case 'confirmed': return 2;
      case 'paid':
      case 'nurse_assigned':
      case 'on_the_way':
      case 'collected':
      case 'processing': return 3;
      case 'result': return 4;
      default: return 1;
    }
  }

  async viewResultDetails(test: any) {
    this.openOrder(test);
  }

  async deleteTest(test: any, event?: Event) {
    if (event) event.stopPropagation();

    const alert = await this.alertController.create({
      header: 'Annuler cette commande ?',
      message: 'Êtes-vous sûr de vouloir supprimer cette demande d\'examen ?',
      buttons: [
        { text: 'Garder', role: 'cancel' },
        { text: 'Supprimer', role: 'destructive', handler: () => this.removeOrder(test) }
      ]
    });
    await alert.present();
  }

  private removeOrder(test: any) {
    this.firestore.collection('orders').doc(test.id).delete().then(() => {
      this.presentToast('Commande supprimée.', 'info');
    }).catch((error) => {
      console.error('Error deleting test:', error);
      this.presentToast('Erreur lors de la suppression.', 'error');
    });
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
