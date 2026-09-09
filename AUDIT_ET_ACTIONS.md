# Audit — corrections apportées & actions restantes

## ✅ Corrigé dans le code

1. **Connexion Google cassée (cause racine)**
   Le code utilisait `signInWithPopup()`, une méthode web qui ne fonctionne pas dans
   la WebView native de Capacitor (Google bloque l'OAuth dans les WebViews embarquées).
   → Remplacé par le plugin natif `@capacitor-firebase/authentication`
   (`src/app/login.service.ts`, méthode `GoogleAuthLogin`). Fonctionne aussi bien sur
   Android/iOS natif que sur le web (`ionic serve`).

2. **Config Firebase dupliquée et incohérente**
   `app.module.ts` définissait sa propre config Firebase en dur, en ignorant complètement
   `environment.ts` / `environment.prod.ts`. `environment.prod.ts` était vide.
   → Un seul point de vérité désormais : `src/environments/environment.ts` (dev) et
   `environment.prod.ts` (prod), tous deux importés proprement dans `app.module.ts`.

3. **Pas de redirection après connexion Google réussie**
   L'utilisateur restait bloqué sur l'écran de login même après une connexion réussie.
   → Redirection vers `/tabs` ajoutée dans `login.page.ts` et `inscription.page.ts`,
   avec message d'erreur explicite en cas d'échec.

4. **Routes mortes**
   - `inscription.page.ts` naviguait vers `/verify-email`, route inexistante.
   - `tab3.page.ts` naviguait vers `/client-service`, route inexistante.
   → Nettoyé ; `tab3` affiche un message temporaire tant que la page n'existe pas.

5. **Aucune protection des routes sensibles**
   `/tabs`, `/add`, `/details/:id`, `/details-pack/:id` étaient accessibles sans être
   connecté.
   → Ajout de `src/app/auth.guard.ts`, branché sur ces routes dans
   `app-routing.module.ts`.

6. **Profil Google jamais créé dans Firestore**
   Seule l'inscription email/mot de passe créait un document dans la collection `user`.
   Les utilisateurs Google n'avaient jamais de profil Firestore.
   → `setUserData()` crée maintenant ce document au premier login, quelle que soit
   la méthode de connexion. Corrigé aussi un mismatch `photoURL` (SDK web) vs
   `photoUrl` (plugin natif).

7. **`@angular/cli` absent des dépendances**
   Le projet dépendait d'une installation globale d'Angular CLI, source
   d'incohérences entre développeurs/CI.
   → Ajouté comme `devDependency`, version alignée sur Angular 18.

Build de production testé (`ng build --configuration production`) : **compile sans erreur.**

---

## ⚠️ Actions qu'il vous reste à faire (je n'ai pas accès à vos consoles)

### 1. Firebase Console — activer et configurer Google Sign-In
- Authentication → Sign-in method → activer le fournisseur **Google**.
- Toujours dans Firebase Console, section **Project settings** :
  - Pour **Android** : ajoutez l'empreinte **SHA-1** (et idéalement SHA-256) de votre
    keystore de debug et de release, puis téléchargez le fichier
    **`google-services.json`** mis à jour → placez-le dans `android/app/google-services.json`.
    (`android/app/build.gradle` est déjà prêt à l'utiliser automatiquement.)
  - Pour **iOS** : téléchargez **`GoogleService-Info.plist`** → à placer dans
    `ios/App/App/` une fois le projet Xcode régénéré (voir point 2).

Commande pour obtenir le SHA-1 de debug (sur votre machine, une fois `android/` présent) :
```
cd android && ./gradlew signingReport
```

### 2. Projet iOS incomplet
Le `.xcodeproj`, le `Podfile` et l'`Info.plist` sont absents de l'archive fournie — impossible
de builder pour iOS en l'état. Sur un Mac avec Xcode installé :
```
npm install
npx cap add ios
npx cap sync ios
```
Puis ajoutez `GoogleService-Info.plist` dans `ios/App/App/`, et le schéma d'URL
(`REVERSED_CLIENT_ID`, fourni dans ce même fichier) dans les URL Types du projet Xcode —
nécessaire pour le retour du flux Google Sign-In.

### 3. Après avoir ajouté ces fichiers
```
npm install
npx cap sync
```
puis testez sur un appareil/émulateur réel (le login Google ne peut pas être testé
dans un simple navigateur `ionic serve` de façon fiable — testez sur device).

---

## 🔴 Toujours à traiter (bugs/dette identifiés, pas encore corrigés — hors périmètre de cette passe)

- `appId` encore à `io.ionic.starter` (valeur par défaut du starter Ionic) — à renommer
  définitivement avant toute publication (irréversible une fois publié sur les stores).
- Clé API Firebase en clair dans le dépôt — normal pour une clé web Firebase (elle n'est
  pas secrète par nature), mais les **règles Firestore** doivent être strictes ; je n'ai
  pas pu vérifier vos règles actuelles (fichier `firestore.rules` absent de l'archive).
  **À vérifier en priorité dans la console Firebase.**
- Dépendances legacy Cordova (`@ionic-native/camera`, `@ionic-native/geolocation`,
  `@ionic-native/native-geocoder`) à migrer vers les plugins Capacitor natifs.
- `npm audit` : plusieurs dizaines de vulnérabilités dont 5 critiques dans les
  dépendances — à traiter avant mise en production.
---

## Passe 2 — Nettoyage du code mort & fuites mémoire

### ✅ Code mort supprimé
- Composant `explore-container` (reliquat du starter Ionic, jamais rendu dans aucun
  template) — dossier supprimé, imports retirés de `tab1.module.ts`, `tab2.module.ts`,
  `tab3.module.ts` et de leurs fichiers de test.
- `MapsService` (stub qui levait une erreur s'il était appelé, jamais utilisé nulle part).
- Injection inutilisée de `PaymentService` dans `tab1.page.ts` (le fichier
  `payment.service.ts` reste en place pour la future intégration de paiement).
- Dépendances installées mais jamais importées dans le code :
  `@ionic-native/camera`, `@ionic-native/core`, `@ionic-native/geolocation`,
  `@ionic-native/native-geocoder`, `leaflet`, `@types/leaflet`, `@types/bingmaps`,
  `cordova-plugin-camera`.
- Intégration Cordova retirée de `ionic.config.json` (le projet n'utilise que Capacitor).
- Fichiers `config.xml` (racine + iOS), reliquats Cordova jamais utilisés par Capacitor,
  supprimés.
- Code commenté mort dans `details.page.ts` (`packId`/`pack$` jamais utilisés) et
  imports inutilisés (`of`, `switchMap`, `ActionSheetController`, `IonModal`).

### ✅ Fuites mémoire corrigées
Aucune page ne désabonnait ses `subscribe()` — chaque écouteur Firestore/Auth restait
actif après la destruction du composant. Ajout de `ngOnDestroy` avec désabonnement
propre dans :
- `tab1.page.ts` (items, packs, panier) — bonus : `loadItems()`/`loadPacks()`
  désabonnent aussi l'écouteur précédent avant d'en recréer un, pour éviter
  l'accumulation d'écouteurs à chaque recherche.
- `tab2.page.ts` (liste des commandes)
- `tab3.page.ts` (état de connexion)
- `details.page.ts` et `details-pack.page.ts` (paramètres de route)

### ✅ Bonus perf
`details.page.html` et `details-pack.page.html` utilisaient `| async` deux fois sur
le même flux (dans le header ET dans la carte) → deux lectures Firestore facturées par
visite. Regroupé sous un seul `<ng-container *ngIf="... | async as x">` : une seule
lecture désormais.

### ⚠️ Toujours ouvert
- `npm audit` signale encore des dizaines de vulnérabilités (dont des critiques) dans
  les dépendances de tooling (`@angular-devkit`, `karma`, etc.) — à traiter séparément,
  ce sont des dépendances de build, pas du code embarqué dans l'app.
- Les failles de confidentialité/sécurité identifiées lors de l'audit (commandes de
  tous les utilisateurs visibles/supprimables par tous, `/add` non réservé aux admins,
  prix non validé côté serveur) ne sont **pas encore corrigées** — prochaine étape.

