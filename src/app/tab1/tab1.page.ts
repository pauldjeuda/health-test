import { Component, ViewChild, OnInit, OnDestroy } from '@angular/core';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { Observable, Subscription } from 'rxjs';
import { ActionSheetController, IonModal, ToastController, NavController } from '@ionic/angular';
import { CartService } from '../cart.service';
import { LocationService } from '../location.service';
import { ThemeService } from '../theme.service';

@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss']
})
export class Tab1Page implements OnInit, OnDestroy {
  @ViewChild(IonModal) modal: IonModal | undefined;
  presentingElement: Element | null = null;

  items: Observable<any[]> | undefined;
  packs: Observable<any[]> | undefined;
  cartItems: any[] = [];
  filteredItems: any[] = [];
  filteredPacks: any[] = [];
  private allItems: any[] = [];
  private allPacks: any[] = [];

  searchTerm: string = '';
  selectedSegment: 'simple' | 'pack' = 'simple';
  selectedCategory: string = 'all';
  isDataLoaded: boolean = false;
  isOrdering: boolean = false;
  isLocating: boolean = false;
  isDarkTheme: boolean = false;

  userName: string = 'Patient';
  manualAddress: string = '';
  useManualAddress: boolean = false;

  deliveryLocation: { latitude?: number; longitude?: number; address: string } | undefined;

  categories = [
    { id: 'all', label: 'Tous les examens', icon: 'apps-outline' },
    { id: 'bilan', label: 'Bilans de santé', icon: 'fitness-outline' },
    { id: 'diabete', label: 'Diabète & Glycémie', icon: 'water-outline' },
    { id: 'ist', label: 'Dépistage IST/MST', icon: 'shield-outline' },
    { id: 'cardio', label: 'Cardiologie', icon: 'heart-outline' },
    { id: 'vitamines', label: 'Vitamines & Fer', icon: 'sunny-outline' }
  ];

  private subscriptions = new Subscription();
  private itemsSub?: Subscription;
  private packsSub?: Subscription;

  constructor(
    public firestore: AngularFirestore,
    private auth: AngularFireAuth,
    private actionSheetCtrl: ActionSheetController,
    private navCtrl: NavController,
    private cartService: CartService,
    private toastController: ToastController,
    private locationService: LocationService,
    public themeService: ThemeService
  ) {
    this.loadItems();
    this.loadPacks();
  }

  ngOnInit() {
    this.presentingElement = document.querySelector('.ion-page');
    this.subscriptions.add(
      this.cartService.cartItems$.subscribe(items => {
        this.cartItems = items;
      })
    );

    // Get theme state
    this.subscriptions.add(
      this.themeService.isDark$.subscribe(isDark => {
        this.isDarkTheme = isDark;
      })
    );

    // Listen to openCart requests from other tabs
    this.subscriptions.add(
      this.cartService.openCart$.subscribe(open => {
        if (open) {
          setTimeout(() => {
            this.openModal();
            this.cartService.resetOpenCart();
          }, 150);
        }
      })
    );

    // Get user display name
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        const u = JSON.parse(storedUser);
        if (u.name) this.userName = u.name.split(' ')[0];
      } catch (e) {
        console.error(e);
      }
    }
  }

  toggleTheme() {
    const isDark = this.themeService.toggleTheme();
    this.presentToast(isDark ? 'Mode sombre activé' : 'Mode clair activé', 'info');
  }

  ngOnDestroy() {
    this.subscriptions.unsubscribe();
    this.itemsSub?.unsubscribe();
    this.packsSub?.unsubscribe();
  }

  loadItems() {
    this.itemsSub?.unsubscribe();
    this.items = this.firestore.collection('tests').valueChanges({ idField: 'id' });
    this.itemsSub = this.items.subscribe(data => {
      this.allItems = data;
      this.applyFilters();
      this.isDataLoaded = true;
    });
  }

  loadPacks() {
    this.packsSub?.unsubscribe();
    this.packs = this.firestore.collection('packs').valueChanges({ idField: 'id' });
    this.packsSub = this.packs.subscribe(data => {
      this.allPacks = data;
      this.applyFilters();
      this.isDataLoaded = true;
    });
  }

  onSegmentChange() {
    this.selectedSegment = this.selectedSegment === 'pack' ? 'pack' : 'simple';
    this.applyFilters();
  }

  selectCategory(catId: string) {
    this.selectedCategory = catId;
    this.applyFilters();
  }

  searchTests() {
    this.applyFilters();
  }

  clearSearch() {
    this.searchTerm = '';
    this.applyFilters();
  }

  private applyFilters() {
    const search = this.searchTerm.trim().toLowerCase();
    const cat = this.selectedCategory;

    this.filteredItems = this.allItems.filter(item => {
      const matchSearch = !search || item.name?.toLowerCase().includes(search) || item.description?.toLowerCase().includes(search);
      const matchCat = cat === 'all' || this.matchesCategory(item, cat);
      return matchSearch && matchCat;
    });

    this.filteredPacks = this.allPacks.filter(pack => {
      const matchSearch = !search || pack.name?.toLowerCase().includes(search) || pack.description?.toLowerCase().includes(search);
      const matchCat = cat === 'all' || this.matchesCategory(pack, cat);
      return matchSearch && matchCat;
    });
  }

  private matchesCategory(item: any, catId: string): boolean {
    const text = ((item.name || '') + ' ' + (item.description || '')).toLowerCase();
    switch (catId) {
      case 'bilan': return text.includes('bilan') || text.includes('complet') || text.includes('checkup');
      case 'diabete': return text.includes('glyc') || text.includes('diab') || text.includes('sucre');
      case 'ist': return text.includes('hiv') || text.includes('vih') || text.includes('ist') || text.includes('mst') || text.includes('serol');
      case 'cardio': return text.includes('cardio') || text.includes('cholest') || text.includes('lipid') || text.includes('coeur');
      case 'vitamines': return text.includes('vitam') || text.includes('fer') || text.includes('calcium') || text.includes('miner');
      default: return true;
    }
  }

  async presentToast(message: string, type: 'success' | 'error' | 'info' = 'info') {
    const toast = await this.toastController.create({
      message,
      duration: 2500,
      position: 'bottom',
      cssClass: type === 'success' ? 'custom-toast-success' : (type === 'error' ? 'custom-toast-error' : ''),
      buttons: [{ icon: 'close-outline', role: 'cancel' }]
    });
    await toast.present();
  }

  addToCart(item: any, event?: Event) {
    if (event) {
      event.stopPropagation();
    }
    this.cartService.addToCart(item);
    this.presentToast(`"${item.name}" ajouté au panier`, 'success');
  }

  updateQuantity(item: any, quantity: number) {
    if (quantity < 1) return;
    this.cartService.updateQuantity(item, quantity);
  }

  removeFromCart(item: any) {
    this.cartService.removeFromCart(item);
  }

  calculateTotal(): number {
    return this.cartService.calculateTotal();
  }

  async getCurrentLocation() {
    this.isLocating = true;
    try {
      const pos = await this.locationService.getCurrentPosition();
      this.deliveryLocation = pos;
      this.useManualAddress = false;
      this.isLocating = false;
      this.presentToast('Adresse GPS récupérée avec succès !', 'success');
    } catch (error) {
      this.isLocating = false;
      this.useManualAddress = true;
      this.presentToast('GPS indisponible. Vous pouvez saisir votre adresse manuellement ci-dessous.', 'info');
    }
  }

  setManualAddress() {
    if (!this.manualAddress.trim()) {
      this.presentToast('Veuillez saisir votre adresse.', 'error');
      return;
    }
    this.deliveryLocation = {
      address: this.manualAddress.trim()
    };
    this.presentToast('Adresse de collecte enregistrée !', 'success');
  }

  async pay() {
    if (this.cartItems.length === 0 || this.calculateTotal() === 0) {
      this.presentToast('Votre panier est vide.', 'error');
      return;
    }

    if (this.useManualAddress && this.manualAddress.trim()) {
      this.deliveryLocation = { address: this.manualAddress.trim() };
    }

    if (!this.deliveryLocation || !this.deliveryLocation.address) {
      this.presentToast('Veuillez renseigner l\'adresse de prélèvement à domicile.', 'error');
      return;
    }

    const user = await this.auth.currentUser;
    if (!user) {
      this.presentToast('Votre session a expiré. Veuillez vous reconnecter.', 'error');
      return;
    }

    this.isOrdering = true;
    const order = {
      uid: user.uid,
      items: this.cartItems,
      totalCost: this.calculateTotal(),
      date: new Date().toISOString(),
      status: 'pending',
      deliveryLocation: this.deliveryLocation
    };

    try {
      await this.firestore.collection('orders').add(order);
      this.isOrdering = false;
      this.presentToast('Commande confirmée avec succès ! Un infirmier vous contactera.', 'success');
      this.cartService.clearCart();
      this.deliveryLocation = undefined;
      this.manualAddress = '';
      if (this.modal) {
        this.modal.dismiss();
      }
      this.navCtrl.navigateRoot('/tabs/tab2');
    } catch (error) {
      this.isOrdering = false;
      console.error(error);
      this.presentToast('Erreur lors de l\'enregistrement de la commande.', 'error');
    }
  }

  canDismiss = async () => {
    return true;
  };

  openModal() {
    if (this.modal) {
      this.modal.present();
    }
  }

  goToDetails(itemId: string) {
    this.navCtrl.navigateForward(`/details/${itemId}`);
  }

  goToDetailsPack(packId: string) {
    this.navCtrl.navigateForward(`/details-pack/${packId}`);
  }
}
