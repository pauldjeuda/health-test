import { Component, OnDestroy, OnInit } from '@angular/core';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { NavController, ToastController } from '@ionic/angular';
import { Subscription } from 'rxjs';
import { CartService } from '../cart.service';
import { ThemeService } from '../theme.service';

@Component({ selector: 'app-tab1', templateUrl: 'tab1.page.html', styleUrls: ['tab1.page.scss'] })
export class Tab1Page implements OnInit, OnDestroy {
  cartItems: any[] = [];
  filteredItems: any[] = [];
  filteredPacks: any[] = [];
  private allItems: any[] = [];
  private allPacks: any[] = [];
  private subscriptions = new Subscription();
  private itemsLoaded = false;
  private packsLoaded = false;

  searchTerm = '';
  selectedSegment: 'simple' | 'pack' = 'simple';
  selectedCategory = 'all';
  isDataLoaded = false;
  isDarkTheme = false;
  userName = 'Patient';

  categories = [
    { id: 'all', label: 'Tout', icon: 'apps-outline' },
    { id: 'bilan', label: 'Bilans', icon: 'fitness-outline' },
    { id: 'diabete', label: 'Glycémie', icon: 'water-outline' },
    { id: 'ist', label: 'IST/MST', icon: 'shield-outline' },
    { id: 'cardio', label: 'Cardio', icon: 'heart-outline' },
    { id: 'vitamines', label: 'Vitamines', icon: 'sunny-outline' }
  ];

  constructor(private firestore: AngularFirestore, private navCtrl: NavController, private cartService: CartService, private toastController: ToastController, public themeService: ThemeService) {}

  ngOnInit() {
    this.subscriptions.add(this.cartService.cartItems$.subscribe(items => this.cartItems = items));
    this.subscriptions.add(this.themeService.isDark$.subscribe(isDark => this.isDarkTheme = isDark));
    this.readUserName();
    this.subscriptions.add(this.firestore.collection('tests').valueChanges({ idField: 'id' }).subscribe(data => {
      this.allItems = data as any[]; this.itemsLoaded = true; this.refreshCatalog();
    }));
    this.subscriptions.add(this.firestore.collection('packs').valueChanges({ idField: 'id' }).subscribe(data => {
      this.allPacks = data as any[]; this.packsLoaded = true; this.refreshCatalog();
    }));
  }

  ngOnDestroy() { this.subscriptions.unsubscribe(); }
  toggleTheme() { this.themeService.toggleTheme(); }
  openCart() { this.navCtrl.navigateForward('/cart'); }
  onSegmentChange() { this.refreshCatalog(); }
  selectCategory(categoryId: string) { this.selectedCategory = categoryId; this.refreshCatalog(); }
  searchTests() { this.refreshCatalog(); }
  clearSearch() { this.searchTerm = ''; this.refreshCatalog(); }
  goToDetails(itemId: string) { this.navCtrl.navigateForward(`/details/${itemId}`); }
  goToDetailsPack(packId: string) { this.navCtrl.navigateForward(`/details-pack/${packId}`); }

  addToCart(item: any, event?: Event) {
    event?.stopPropagation();
    this.cartService.addToCart(item);
    this.presentToast(`${item.name} ajouté au panier`);
  }

  private readUserName() {
    try { const user = JSON.parse(localStorage.getItem('user') || '{}'); if (user.name) this.userName = user.name.split(' ')[0]; }
    catch { this.userName = 'Patient'; }
  }

  private refreshCatalog() {
    this.isDataLoaded = this.itemsLoaded && this.packsLoaded;
    const query = this.searchTerm.trim().toLowerCase();
    this.filteredItems = this.allItems.filter(item => this.matchesQuery(item, query) && this.matchesCategory(item, this.selectedCategory));
    this.filteredPacks = this.allPacks.filter(pack => this.matchesQuery(pack, query) && this.matchesCategory(pack, this.selectedCategory));
  }

  private matchesQuery(item: any, query: string) { return !query || `${item.name || ''} ${item.description || ''}`.toLowerCase().includes(query); }

  private matchesCategory(item: any, categoryId: string) {
    if (categoryId === 'all') return true;
    const text = `${item.name || ''} ${item.description || ''}`.toLowerCase();
    const terms: Record<string, string[]> = {
      bilan: ['bilan', 'complet', 'checkup'], diabete: ['glyc', 'diab', 'sucre'],
      ist: ['hiv', 'vih', 'ist', 'mst', 'serol'], cardio: ['cardio', 'cholest', 'lipid', 'coeur'],
      vitamines: ['vitam', 'fer', 'calcium', 'miner']
    };
    return (terms[categoryId] || []).some(term => text.includes(term));
  }

  private async presentToast(message: string) {
    const toast = await this.toastController.create({ message, duration: 1900, position: 'bottom', cssClass: 'custom-toast-success' });
    await toast.present();
  }
}
