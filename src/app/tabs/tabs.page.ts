import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-tabs',
  templateUrl: 'tabs.page.html',
  styleUrls: ['tabs.page.scss']
})
export class TabsPage implements OnInit, OnDestroy {
  activeTabIndex: number = 0;
  private routerSub?: Subscription;

  constructor(private router: Router) {}

  ngOnInit() {
    this.updateActiveTab(this.router.url);
    this.routerSub = this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        this.updateActiveTab(event.urlAfterRedirects || event.url);
      });
  }

  ngOnDestroy() {
    this.routerSub?.unsubscribe();
  }

  setActiveTab(index: number) {
    this.activeTabIndex = index;
  }

  private updateActiveTab(url: string) {
    if (url.includes('tab2')) {
      this.activeTabIndex = 1;
    } else if (url.includes('tab3')) {
      this.activeTabIndex = 2;
    } else {
      this.activeTabIndex = 0;
    }
  }
}
