import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';

@Injectable({
  providedIn: 'root'
})
export class LocationService {

  constructor() {}

  async getCurrentPosition(): Promise<{ latitude: number, longitude: number, address: string }> {
    const position = await this.getDevicePosition();
    const latitude = position.coords.latitude;
    const longitude = position.coords.longitude;
    const address = await this.reverseGeocode(latitude, longitude);
    return { latitude, longitude, address };
  }

  private async getDevicePosition(): Promise<GeolocationPosition> {
    if (Capacitor.isNativePlatform()) {
      let permissions = await Geolocation.checkPermissions();
      const hasPermission = () => permissions.location === 'granted'
        || (Capacitor.getPlatform() === 'android' && permissions.coarseLocation === 'granted');

      if (!hasPermission()) {
        permissions = await Geolocation.requestPermissions();
      }
      if (!hasPermission()) {
        throw new Error('L’autorisation de localisation est nécessaire pour utiliser cette adresse.');
      }

      return await this.withTimeout(
        Geolocation.getCurrentPosition({ enableHighAccuracy: true, maximumAge: 30000, timeout: 15000 }),
        20000
      ) as GeolocationPosition;
    }

    if (!navigator.geolocation) {
      throw new Error('La géolocalisation n’est pas disponible sur cet appareil.');
    }
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        maximumAge: 30000,
        timeout: 15000
      });
    });
  }

  private withTimeout<T>(promise: Promise<T>, milliseconds: number): Promise<T> {
    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => reject(new Error('La localisation met trop de temps à répondre.')), milliseconds);
      promise.then(value => { clearTimeout(timeoutId); resolve(value); }, error => { clearTimeout(timeoutId); reject(error); });
    });
  }

  private async reverseGeocode(latitude: number, longitude: number): Promise<string> {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error('Impossible de résoudre cette position en adresse.');
      const data = await response.json();
      if (!data.display_name) throw new Error('Aucune adresse n’a été trouvée pour cette position.');
      return data.display_name;
    } finally {
      clearTimeout(timeoutId);
    }
  }
}
