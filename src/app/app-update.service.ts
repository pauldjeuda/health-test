import { Injectable } from '@angular/core';
import { App } from '@capacitor/app';
import { Capacitor, PluginListenerHandle, registerPlugin } from '@capacitor/core';

interface ApkInstallerPlugin {
  downloadAndInstall(options: { downloadUrl: string; version: string }): Promise<{ status: string }>;
  addListener(eventName: 'updateDownloadProgress', listenerFunc: (event: { percent: number }) => void): Promise<PluginListenerHandle>;
}

const ApkInstaller = registerPlugin<ApkInstallerPlugin>('ApkInstaller');

export interface AppRelease {
  version: string;
  notes: string;
  releaseUrl: string;
  apkUrl?: string;
}

export interface ReleaseCheck {
  currentVersion: string;
  latestVersion: string;
  updateAvailable: boolean;
  release: AppRelease;
}

@Injectable({ providedIn: 'root' })
export class AppUpdateService {
  private readonly releasesUrl = 'https://api.github.com/repos/pauldjeuda/health-test/releases/latest';

  async getCurrentVersion(): Promise<string> {
    if (!Capacitor.isNativePlatform()) return '1.0.0';
    try {
      const appInfo = await App.getInfo();
      return appInfo.version || '1.0.0';
    } catch {
      return '1.0.0';
    }
  }

  async checkForUpdates(): Promise<ReleaseCheck> {
    const currentVersion = await this.getCurrentVersion();
    const response = await fetch(this.releasesUrl, {
      headers: { Accept: 'application/vnd.github+json' }
    });

    if (response.status === 404) {
      throw new Error('Aucune version publiée n’est disponible pour le moment.');
    }
    if (!response.ok) {
      throw new Error('La vérification des mises à jour a échoué. Réessayez dans un instant.');
    }

    const latest = await response.json();
    const version = String(latest.tag_name || '').replace(/^v/i, '');
    if (!version) throw new Error('La release ne contient pas de numéro de version valide.');

    const assets = Array.isArray(latest.assets) ? latest.assets : [];
    const apk = assets.find((asset: any) => /^healthtest-latest\.apk$/i.test(asset.name))
      || assets.find((asset: any) => String(asset.name || '').toLowerCase() === `healthtest-v${version.toLowerCase()}.apk`);
    const release: AppRelease = {
      version,
      notes: String(latest.body || '').trim(),
      releaseUrl: String(latest.html_url || 'https://github.com/pauldjeuda/health-test/releases/latest'),
      apkUrl: apk?.browser_download_url
    };

    return {
      currentVersion,
      latestVersion: version,
      updateAvailable: this.compareVersions(version, currentVersion) > 0,
      release
    };
  }

  async downloadAndInstall(release: AppRelease): Promise<void> {
    if (Capacitor.getPlatform() !== 'android') {
      throw new Error('L’installation automatique est disponible uniquement sur Android.');
    }
    if (!release.apkUrl) {
      throw new Error('Aucun fichier APK n’est joint à cette release.');
    }
    await ApkInstaller.downloadAndInstall({ downloadUrl: release.apkUrl, version: release.version });
  }

  async addDownloadProgressListener(listener: (percent: number) => void): Promise<PluginListenerHandle | null> {
    if (Capacitor.getPlatform() !== 'android') return null;
    try {
      return await ApkInstaller.addListener('updateDownloadProgress', event => listener(event.percent));
    } catch {
      return null;
    }
  }

  private compareVersions(left: string, right: string): number {
    const parts = (value: string) => value.split(/[.+-]/).map(part => Number.parseInt(part, 10) || 0);
    const a = parts(left);
    const b = parts(right);
    for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
      const difference = (a[index] || 0) - (b[index] || 0);
      if (difference !== 0) return difference > 0 ? 1 : -1;
    }
    return 0;
  }
}
