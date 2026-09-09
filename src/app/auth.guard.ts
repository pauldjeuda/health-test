import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { Observable, map, take, switchMap, timer, of } from 'rxjs';
import { LoginService } from './login.service';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(private auth: AngularFireAuth, private router: Router, private loginService: LoginService) {}

  canActivate(): Observable<boolean | UrlTree> {
    // First check localStorage for an immediate answer (prevents flash-of-login).
    // Firebase SDK may still be initialising its auth state from the network,
    // so authState can emit null even when the user IS logged in.
    const localUser = localStorage.getItem('user');
    if (localUser) {
      try {
        const parsed = JSON.parse(localUser);
        if (parsed && (parsed.uid || parsed.email)) {
          return of(true);
        }
      } catch (e) {
        // continue to Firebase check
      }
    }

    // No local session — wait for Firebase auth state (give it time to init)
    return this.auth.authState.pipe(
      take(1),
      map(user => {
        if (user) {
          return true;
        }
        return this.router.parseUrl('/login');
      })
    );
  }
}
