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
      badge: 'Analyses Médicales 2.0',
      title: 'Vos bilans de santé en toute simplicité',
      subtitle: 'Commandez des examens fiables (glycémie, MST, bilan complet, etc.) sans attente en laboratoire.',
      icon: 'flask-outline',
      gradientClass: 'gradient-teal'
    },
    {
      badge: 'Confort Absolu',
      title: 'Prélèvement chez vous par un infirmier',
      subtitle: 'Un professionnel de santé qualifié intervient à l’adresse et au créneau de votre convenance.',
      icon: 'home-outline',
      gradientClass: 'gradient-blue'
    },
    {
      badge: 'Sécurité & Vitesse',
      title: 'Résultats certifiés disponibles en ligne',
      subtitle: 'Suivez le traitement de vos échantillons en temps réel et recevez vos résultats médicaux sécurisés.',
      icon: 'shield-checkmark-outline',
      gradientClass: 'gradient-purple'
    }
  ];

  constructor(private router: Router) { }

  ngOnInit() {
    // Si l'utilisateur est déjà connecté, on peut le rediriger
    const user = localStorage.getItem('user');
    if (user) {
      this.router.navigateByUrl('/tabs');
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
    this.router.navigateByUrl('/login');
  }

  goToRegister() {
    this.router.navigateByUrl('/inscription');
  }
}
