import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { firstValueFrom, take } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AdminGuard implements CanActivate {
  constructor(private auth: AngularFireAuth, private router: Router) {}

  async canActivate(): Promise<boolean | UrlTree> {
    const user = await firstValueFrom(this.auth.authState.pipe(take(1)));
    if (!user) return this.router.parseUrl('/login');
    try {
      const token = await user.getIdTokenResult(true);
      return token.claims['admin'] === true ? true : this.router.parseUrl('/tabs/tab3');
    } catch (error) {
      console.error('Unable to verify administrator access:', error);
      return this.router.parseUrl('/tabs/tab3');
    }
  }
}
