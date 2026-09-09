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
    // Simple auth state routing — no redirect handling needed anymore
    this.auth.authState.pipe(take(1)).subscribe(user => {
      const hasLocalSession = !!localStorage.getItem('user');
      const currentPath = window.location.pathname;

      if (user || hasLocalSession) {
        // Authenticated: if on login/init/root, navigate to tabs
        if (currentPath === '/' || currentPath === '/login' || currentPath === '/init') {
          this.router.navigateByUrl('/tabs/tab1');
        }
      } else {
        // Not authenticated: if trying to access protected area, go to login
        if (currentPath.startsWith('/tabs') || currentPath === '/') {
          this.router.navigateByUrl('/login');
        }
      }
    });
  }
}
