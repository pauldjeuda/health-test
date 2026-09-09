import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private isDarkSubject = new BehaviorSubject<boolean>(false);
  public isDark$: Observable<boolean> = this.isDarkSubject.asObservable();

  constructor() {
    this.initTheme();
  }

  private initTheme() {
    const savedTheme = localStorage.getItem('app-theme');
    let isDark = false;

    if (savedTheme) {
      isDark = savedTheme === 'dark';
    } else {
      // Vérifier la préférence système
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      isDark = prefersDark;
    }

    this.applyTheme(isDark);
  }

  public toggleTheme(): boolean {
    const nextState = !this.isDarkSubject.value;
    this.applyTheme(nextState);
    return nextState;
  }

  public setTheme(isDark: boolean): void {
    this.applyTheme(isDark);
  }

  public isDarkMode(): boolean {
    return this.isDarkSubject.value;
  }

  private applyTheme(isDark: boolean) {
    this.isDarkSubject.next(isDark);
    localStorage.setItem('app-theme', isDark ? 'dark' : 'light');

    if (isDark) {
      document.body.classList.add('dark-theme');
      document.documentElement.classList.add('dark-theme');
    } else {
      document.body.classList.remove('dark-theme');
      document.documentElement.classList.remove('dark-theme');
    }
  }
}
