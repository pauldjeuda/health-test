import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { take } from 'rxjs';
import { ThemeService } from './theme.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss']
})
export class AppComponent implements OnInit {
  constructor(
    private auth: AngularFireAuth, 
    private router: Router,
    private themeService: ThemeService
  ) { }

  ngOnInit() {
    this.auth.authState.pipe(take(1)).subscribe(user => {
      const hasLocalSession = !!localStorage.getItem('user');
      const hasSeenOnboarding = localStorage.getItem('healthtest-onboarding-seen') === 'true';
      const currentPath = window.location.pathname;
      const isFirstOpen = !hasSeenOnboarding;

      if (isFirstOpen && (currentPath === '/' || currentPath === '/login' || currentPath.startsWith('/tabs'))) {
        this.router.navigateByUrl('/init');
        return;
      }

      if (user || hasLocalSession) {
        if (currentPath === '/' || currentPath === '/login' || currentPath === '/init') {
          this.router.navigateByUrl('/tabs/tab1');
        }
      } else if (currentPath.startsWith('/tabs')) {
        this.router.navigateByUrl('/login');
      } else if (currentPath === '/' || (currentPath === '/init' && hasSeenOnboarding)) {
        this.router.navigateByUrl('/login');
      }
    });
  }
}
