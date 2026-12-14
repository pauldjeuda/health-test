import { Injectable } from '@angular/core';
import { AngularFireAuth } from '@angular/fire/compat/auth';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { Capacitor } from '@capacitor/core';
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import { Router } from '@angular/router';
import { first, filter, timeout } from 'rxjs/operators';

interface UserData {
  name?: string;
  email?: string;
  uid?: string;
}

@Injectable({ providedIn: 'root' })
export class LoginService {
  private userName: string = ''; // Variable pour stocker le nom de l'utilisateur

  constructor(private oAuth: AngularFireAuth, private fireBase: AngularFirestore, private router: Router) {}

  async GoogleAuthLogin(): Promise<any> {
    if (Capacitor.getPlatform() === 'web') {
      const provider = new firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });

      // Hybrid approach: start signInWithPopup AND listen to authState.
      // The COOP error blocks Firebase's popup.closed polling, but the auth
      // itself still completes via postMessage/BroadcastChannel. The authState
      // listener catches the successful login even when the popup promise hangs.
      return new Promise<any>((resolve, reject) => {
        let resolved = false;

        // Fallback: listen for Firebase auth state change
        const authSub = this.oAuth.authState.pipe(
          filter(user => !!user), // Only when a user appears
          first(),
          timeout(120000) // 2 min safety timeout
        ).subscribe({
          next: async (user) => {
            if (resolved) return;
            resolved = true;
            await this.setUserData(user);
            resolve({ user });
          },
          error: () => {
            // Timeout or error — user probably cancelled
            if (!resolved) {
              resolved = true;
              resolve(null);
            }
          }
        });

        // Primary: try signInWithPopup
        this.oAuth.signInWithPopup(provider)
          .then(async (result) => {
            authSub.unsubscribe();
            if (resolved) return; // Already handled by authState
            resolved = true;
            if (result?.user) {
              await this.setUserData(result.user);
              resolve(result);
            } else {
              resolve(null);
            }
          })
          .catch((err) => {
            authSub.unsubscribe();
            if (resolved) return; // Already handled by authState
            resolved = true;
            // popup-closed-by-user is not a real error — user just cancelled
            if (err?.code === 'auth/popup-closed-by-user' ||
                err?.code === 'auth/cancelled-popup-request') {
              resolve(null);
            } else {
              reject(err);
            }
          });
      });
    }

    // KIV's native flow uses the Capacitor Firebase plugin with a bounded wait.
    // This app also uses AngularFire for guards and Firestore, so exchange the
    // native Google credential for a Firebase JS SDK session before continuing.
    const nativeResult = await this.withTimeout(
      FirebaseAuthentication.signInWithGoogle({ skipNativeAuth: true }),
      120_000
    );
    const nativeCredential = nativeResult.credential;
    if (!nativeCredential || (!nativeCredential.idToken && !nativeCredential.accessToken)) {
      const error: any = new Error('Google did not return an authentication credential.');
      error.code = 'google/missing-credential';
      throw error;
    }

    const googleCredential = firebase.auth.GoogleAuthProvider.credential(
      nativeCredential.idToken ?? null,
      nativeCredential.accessToken ?? null
    );
    const result = await this.oAuth.signInWithCredential(googleCredential);
    if (!result.user) {
      const error: any = new Error('Firebase returned no signed-in user.');
      error.code = 'google/missing-user';
      throw error;
    }
    await this.setUserData(result.user);
    return result;
  }

  private withTimeout<T>(promise: Promise<T>, milliseconds: number): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        const error: any = new Error('Google sign-in timed out.');
        error.code = 'timeout';
        reject(error);
      }, milliseconds);

      promise.then(
        value => { clearTimeout(timeoutId); resolve(value); },
        error => { clearTimeout(timeoutId); reject(error); }
      );
    });
  }

  /** Returns null when the user dismissed Google sign-in. */
  getGoogleAuthErrorMessage(error: any): string | null {
    const code = String(error?.code ?? '').toLowerCase();
    const details = `${code} ${String(error?.message ?? '')}`.toLowerCase();

    if (code.includes('cancel') || details.includes('sign_in_canceled') || details.includes('popup-closed-by-user')) {
      return null;
    }
    if (code === 'timeout') {
      return 'La connexion Google prend trop de temps. Vérifiez votre réseau puis réessayez.';
    }
    if (details.includes('operation-not-allowed')) {
      return 'La connexion Google doit être activée dans les paramètres Firebase du projet.';
    }
    if (code === 'google/missing-credential' || code === 'google/missing-user' ||
        details.includes('developer_error') || details.includes('default_web_client_id') ||
        details.includes('google-services.json') || details.includes('sha') ||
        /(^|[^0-9])10([^0-9]|$)/.test(details)) {
      return 'La configuration Google de cette version Android est incomplète. Vérifiez le client OAuth Android et sa signature SHA-1 dans Firebase.';
    }
    if (details.includes('network') || details.includes('unavailable')) {
      return 'Connexion réseau indisponible. Vérifiez votre connexion puis réessayez.';
    }
    return 'Connexion Google impossible pour le moment. Veuillez réessayer.';
  }

  PwdEmailAuthLogin(email: string, password: string): Promise<any> {
    return this.oAuth.signInWithEmailAndPassword(email, password).then((result) => {
      this.setUserData(result.user);
    });
  }

  sendPasswordResetEmail(email: string): Promise<void> {
    return this.oAuth.sendPasswordResetEmail(email);
  }

  async updatePatientName(name: string): Promise<void> {
    const user = await this.oAuth.currentUser;
    if (!user) throw new Error('Utilisateur non connecté.');
    await user.updateProfile({ displayName: name });
    await this.fireBase.collection('user').doc(user.uid).set({
      uid: user.uid,
      email: user.email ?? '',
      name
    }, { merge: true });
    const saved = JSON.parse(localStorage.getItem('user') || '{}');
    localStorage.setItem('user', JSON.stringify({ ...saved, uid: user.uid, email: user.email, name }));
    this.userName = name;
  }

  async PwdEmailAuthRegister(email: string, password: string, name: string): Promise<{ profileSaved: boolean; verificationEmailSent: boolean }> {
    const result = await this.oAuth.createUserWithEmailAndPassword(email, password);
    if (!result.user) throw new Error('Firebase n’a pas renvoyé le compte créé.');

    const user = result.user;
    this.setUserName(name);
    try {
      localStorage.setItem('user', JSON.stringify({
        uid: user.uid,
        email: user.email,
        name,
        photoURL: user.photoURL,
        emailVerified: user.emailVerified
      }));
    } catch (error) {
      console.warn('Unable to cache the newly created user profile:', error);
    }

    let profileSaved = true;
    try {
      await this.addUser({ uid: user.uid, email: user.email ?? '', name });
    } catch (error) {
      profileSaved = false;
      console.warn('Unable to save the newly created user profile:', error);
    }

    let verificationEmailSent = true;
    try {
      await this.SendVerificationMail();
    } catch (error) {
      verificationEmailSent = false;
      console.warn('Unable to send the email verification message:', error);
    }

    return { profileSaved, verificationEmailSent };
  }

  SendVerificationMail() {
    return this.oAuth.currentUser.then((user: any) => {
      return user.sendEmailVerification();
    });
  }

  addUser(user: UserData) {
    return this.fireBase.collection('user').doc(user.uid).set(user);
  }

  async setUserData(user: any): Promise<void> {
    // The native plugin returns `photoUrl`, the Firebase web SDK returns `photoURL`.
    const photoURL = user.photoURL ?? user.photoUrl ?? null;
    const name = user.displayName || user.name || (user.email ? user.email.split('@')[0] : 'Patient');

    const userProfileData = {
      uid: user.uid,
      email: user.email,
      name,
      photoURL,
      emailVerified: user.emailVerified
    };

    // Save synchronously so guards and controllers immediately see the logged in user
    localStorage.setItem('user', JSON.stringify(userProfileData));
    this.userName = name;

    try {
      const snapshot = await this.fireBase.collection('user').doc(user.uid).get().toPromise();
      const userData: any = snapshot && snapshot.exists ? snapshot.data() : null;

      if (!userData) {
        await this.addUser({ uid: user.uid, email: user.email ?? '', name });
      } else if (userData?.name && userData.name !== name) {
        userProfileData.name = userData.name;
        this.userName = userData.name;
        localStorage.setItem('user', JSON.stringify(userProfileData));
      }
    } catch (e) {
      console.warn('Firestore profile sync error:', e);
    }
  }

  setUserName(name: string) {
    this.userName = name;
  }

  getUserName(): string {
    return this.userName;
  }

  get isLoggedIn(): boolean {
    const user = JSON.parse(localStorage.getItem('user')!);
    return user !== null;
  }

  SignOut() {
    return Promise.all([
      this.oAuth.signOut(),
      FirebaseAuthentication.signOut()
    ]).then(() => {
      localStorage.removeItem('user');
      this.router.navigate(['login']);
    });
  }
}
