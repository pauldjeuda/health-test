import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

interface OnboardingSlide {
  badge: string;
  title: string;
  subtitle: string;
  icon: string;
  gradientClass: string;
}

@Component({
  selector: 'app-init',
  templateUrl: './init.page.html',
  styleUrls: ['./init.page.scss'],
})
export class InitPage implements OnInit {
  currentStep: number = 0;

  slides: OnboardingSlide[] = [
    {
      badge: 'Simple & proche',
      title: 'Des analyses à domicile.',
      subtitle: 'Choisissez vos examens. Un professionnel de santé se déplace chez vous.',
      icon: 'home-outline',
      gradientClass: 'gradient-teal'
    },
    {
      badge: 'Suivi sécurisé',
      title: 'Suivez chaque étape.',
      subtitle: 'Retrouvez vos demandes et vos comptes-rendus dans un seul espace.',
      icon: 'shield-checkmark-outline',
      gradientClass: 'gradient-teal'
    }
  ];

  constructor(private router: Router) { }

  ngOnInit() {
    if (localStorage.getItem('healthtest-onboarding-seen') === 'true') {
      this.openApp();
    }
  }

  nextStep() {
    if (this.currentStep < this.slides.length - 1) {
      this.currentStep++;
    } else {
      this.goToLogin();
    }
  }

  setStep(index: number) {
    this.currentStep = index;
  }

  goToLogin() {
    localStorage.setItem('healthtest-onboarding-seen', 'true');
    this.openApp();
  }

  private openApp() {
    const destination = localStorage.getItem('user') ? '/tabs/tab1' : '/login';
    this.router.navigateByUrl(destination);
  }

  goToRegister() {
    this.router.navigateByUrl('/inscription');
  }
}
