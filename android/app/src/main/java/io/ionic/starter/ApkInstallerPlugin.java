package io.ionic.starter;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "ApkInstaller")
public class ApkInstallerPlugin extends Plugin {
    private static final long MAX_APK_SIZE = 200L * 1024L * 1024L;
    private final ExecutorService downloadExecutor = Executors.newSingleThreadExecutor();
    private File downloadedApk;

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        String downloadUrl = call.getString("downloadUrl", "");
        if (!isTrustedGithubUrl(downloadUrl)) {
            call.reject("Le lien de téléchargement GitHub est invalide.");
            return;
        }

        downloadExecutor.execute(() -> downloadApk(call, downloadUrl));
    }

    private boolean isTrustedGithubUrl(String value) {
        try {
            URL url = new URL(value);
            String host = url.getHost().toLowerCase();
            return "https".equalsIgnoreCase(url.getProtocol())
                && ("github.com".equals(host) || host.endsWith(".githubusercontent.com"));
        } catch (Exception exception) {
            return false;
        }
    }

    private void downloadApk(PluginCall call, String downloadUrl) {
        HttpURLConnection connection = null;
        FileOutputStream output = null;
        InputStream input = null;
        try {
            connection = (HttpURLConnection) new URL(downloadUrl).openConnection();
            connection.setConnectTimeout(20000);
            connection.setReadTimeout(30000);
            connection.setInstanceFollowRedirects(true);
            connection.setRequestProperty("Accept", "application/vnd.android.package-archive");
            connection.connect();

            int responseCode = connection.getResponseCode();
            if (responseCode < 200 || responseCode >= 300) {
                throw new IllegalStateException("GitHub n’a pas pu fournir le fichier APK.");
            }
            int contentLength = connection.getContentLength();
            if (contentLength > MAX_APK_SIZE) {
                throw new IllegalStateException("Le fichier APK dépasse la taille autorisée.");
            }

            File updateDirectory = new File(getContext().getCacheDir(), "updates");
            if (!updateDirectory.exists() && !updateDirectory.mkdirs()) {
                throw new IllegalStateException("Impossible de préparer le téléchargement.");
            }
            File target = new File(updateDirectory, "healthtest-update.apk");
            if (target.exists() && !target.delete()) {
                throw new IllegalStateException("Impossible de remplacer l’ancien fichier APK.");
            }

            input = connection.getInputStream();
            output = new FileOutputStream(target);
            byte[] buffer = new byte[16384];
            long totalRead = 0;
            int bytesRead;
            int lastPercent = -1;
            while ((bytesRead = input.read(buffer)) != -1) {
                totalRead += bytesRead;
                if (totalRead > MAX_APK_SIZE) {
                    throw new IllegalStateException("Le fichier APK dépasse la taille autorisée.");
                }
                output.write(buffer, 0, bytesRead);
                if (contentLength > 0) {
                    int percent = (int) Math.min(100, totalRead * 100 / contentLength);
                    if (percent != lastPercent) {
                        lastPercent = percent;
                        notifyDownloadProgress(percent);
                    }
                }
            }
            output.flush();
            if (totalRead == 0) throw new IllegalStateException("Le fichier APK téléchargé est vide.");

            downloadedApk = target;
            notifyDownloadProgress(100);
            getActivity().runOnUiThread(() -> requestInstallPermissionOrInstall(call));
        } catch (Exception exception) {
            String message = exception.getMessage() == null ? "Échec du téléchargement de la mise à jour." : exception.getMessage();
            getActivity().runOnUiThread(() -> call.reject(message));
        } finally {
            try { if (input != null) input.close(); } catch (Exception ignored) {}
            try { if (output != null) output.close(); } catch (Exception ignored) {}
            if (connection != null) connection.disconnect();
        }
    }

    private void notifyDownloadProgress(int percent) {
        JSObject event = new JSObject();
        event.put("percent", percent);
        getActivity().runOnUiThread(() -> notifyListeners("updateDownloadProgress", event));
    }

    private void requestInstallPermissionOrInstall(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            && !getContext().getPackageManager().canRequestPackageInstalls()) {
            Intent settingsIntent = new Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + getContext().getPackageName())
            );
            startActivityForResult(call, settingsIntent, "onInstallPermissionResult");
            return;
        }
        openSystemInstaller(call);
    }

    @ActivityCallback
    private void onInstallPermissionResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            && !getContext().getPackageManager().canRequestPackageInstalls()) {
            call.reject("Autorisez HealthTest à installer cette mise à jour dans les réglages Android.");
            return;
        }
        openSystemInstaller(call);
    }

    private void openSystemInstaller(PluginCall call) {
        if (downloadedApk == null || !downloadedApk.exists()) {
            call.reject("Le fichier de mise à jour est introuvable.");
            return;
        }
        try {
            Uri apkUri = FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".fileprovider",
                downloadedApk
            );
            Intent installIntent = new Intent(Intent.ACTION_VIEW);
            installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
            installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(installIntent);
            JSObject result = new JSObject();
            result.put("status", "installer_opened");
            call.resolve(result);
        } catch (Exception exception) {
            call.reject("Android n’a pas pu ouvrir l’installation de l’APK.", exception);
        }
    }
}
