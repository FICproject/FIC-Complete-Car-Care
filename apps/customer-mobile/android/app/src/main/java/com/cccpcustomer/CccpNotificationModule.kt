package com.cccpcustomer

import android.Manifest
import android.annotation.SuppressLint
import android.app.DownloadManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.BitmapFactory
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class CccpNotificationModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "CccpNotification"

  private fun ensureChannel(manager: NotificationManager) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channel = NotificationChannel(
          CHANNEL_ID,
          "CCCP Roadside Alerts",
          NotificationManager.IMPORTANCE_HIGH
      ).apply {
        description = "CCCP Emergency Assistance, Booking & Service Updates"
        enableLights(true)
        lightColor = 0xFFFF9418.toInt()
      }
      manager.createNotificationChannel(channel)
    }
  }

  @ReactMethod
  fun showNotification(title: String, message: String) {
    val context = reactApplicationContext
    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    ensureChannel(manager)

    val intent = Intent(context, MainActivity::class.java).apply {
      flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
    }
    val pendingIntent = PendingIntent.getActivity(
        context,
        0,
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val largeIcon = BitmapFactory.decodeResource(context.resources, R.drawable.cccp_logo)

    val builder = NotificationCompat.Builder(context, CHANNEL_ID)
        .setSmallIcon(R.mipmap.ic_launcher)
        .setLargeIcon(largeIcon)
        .setColor(0xFFFF9418.toInt())
        .setColorized(true)
        .setContentTitle(title)
        .setContentText(message)
        .setStyle(NotificationCompat.BigTextStyle().bigText(message))
        .setPriority(NotificationCompat.PRIORITY_HIGH)
        .setAutoCancel(true)
        .setContentIntent(pendingIntent)

    val id = (System.currentTimeMillis() % Int.MAX_VALUE).toInt()
    manager.notify(id, builder.build())
  }

  @SuppressLint("MissingPermission")
  @ReactMethod
  fun getCurrentLocation(promise: Promise) {
    val context = reactApplicationContext
    val hasFine = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.ACCESS_FINE_LOCATION
    ) == PackageManager.PERMISSION_GRANTED
    val hasCoarse = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.ACCESS_COARSE_LOCATION
    ) == PackageManager.PERMISSION_GRANTED

    if (!hasFine && !hasCoarse) {
      promise.reject("PERMISSION_DENIED", "Location permission is not granted.")
      return
    }

    val locationManager = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager
    if (locationManager == null) {
      promise.reject("GPS_UNAVAILABLE", "Location manager is unavailable on this device.")
      return
    }

    val gpsEnabled = try {
      locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER)
    } catch (_: Exception) {
      false
    }
    val networkEnabled = try {
      locationManager.isProviderEnabled(LocationManager.NETWORK_PROVIDER)
    } catch (_: Exception) {
      false
    }

    if (!gpsEnabled && !networkEnabled) {
      promise.reject("GPS_DISABLED", "Location/GPS is turned off on your device. Please enable it in settings.")
      return
    }

    val mainHandler = Handler(Looper.getMainLooper())
    mainHandler.post {
      try {
        val candidates = mutableListOf<Location>()
        if (hasFine && gpsEnabled) {
          locationManager.getLastKnownLocation(LocationManager.GPS_PROVIDER)?.let { candidates.add(it) }
        }
        if (networkEnabled) {
          locationManager.getLastKnownLocation(LocationManager.NETWORK_PROVIDER)?.let { candidates.add(it) }
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
          try {
            locationManager.getLastKnownLocation(LocationManager.FUSED_PROVIDER)?.let { candidates.add(it) }
          } catch (_: Exception) {
            // ignore unsupported fused provider
          }
        }

        val now = System.currentTimeMillis()
        val recentBest = candidates
            .filter { now - it.time <= 120_000L }
            .minByOrNull { it.accuracy }

        var resolved = false
        val listener = object : LocationListener {
          override fun onLocationChanged(location: Location) {
            if (resolved) return
            resolved = true
            try {
              locationManager.removeUpdates(this)
            } catch (_: Exception) {
              // ignore
            }
            val map = Arguments.createMap().apply {
              putDouble("latitude", location.latitude)
              putDouble("longitude", location.longitude)
              putDouble("accuracy", location.accuracy.toDouble())
            }
            promise.resolve(map)
          }

          @Deprecated("Deprecated in Java")
          override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
          override fun onProviderEnabled(provider: String) {}
          override fun onProviderDisabled(provider: String) {}
        }

        if (recentBest != null && recentBest.accuracy <= 100f) {
          val map = Arguments.createMap().apply {
            putDouble("latitude", recentBest.latitude)
            putDouble("longitude", recentBest.longitude)
            putDouble("accuracy", recentBest.accuracy.toDouble())
          }
          promise.resolve(map)
          return@post
        }

        if (hasFine && gpsEnabled) {
          locationManager.requestLocationUpdates(
              LocationManager.GPS_PROVIDER,
              0L,
              0f,
              listener,
              Looper.getMainLooper()
          )
        }
        if (networkEnabled) {
          locationManager.requestLocationUpdates(
              LocationManager.NETWORK_PROVIDER,
              0L,
              0f,
              listener,
              Looper.getMainLooper()
          )
        }

        mainHandler.postDelayed({
          if (resolved) return@postDelayed
          resolved = true
          try {
            locationManager.removeUpdates(listener)
          } catch (_: Exception) {
            // ignore
          }
          val fallback = candidates.maxByOrNull { it.time }
          if (fallback != null) {
            val map = Arguments.createMap().apply {
              putDouble("latitude", fallback.latitude)
              putDouble("longitude", fallback.longitude)
              putDouble("accuracy", fallback.accuracy.toDouble())
            }
            promise.resolve(map)
          } else {
            promise.reject("LOCATION_TIMEOUT", "Could not acquire GPS fix in time. Please move near a window or enter address manually.")
          }
        }, 12_000L)
      } catch (e: Exception) {
        promise.reject("LOCATION_ERROR", e.message ?: "Unable to fetch current location.")
      }
    }
  }

  @ReactMethod
  fun openLocationSettings() {
    try {
      val intent = Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      reactApplicationContext.startActivity(intent)
    } catch (_: Exception) {
      // ignore if settings intent unavailable
    }
  }

  @ReactMethod
  fun downloadPolicyDocument(url: String, token: String, fileName: String, mimeType: String, promise: Promise) {
    try {
      val context = reactApplicationContext
      val safeName = fileName.replace(Regex("[^a-zA-Z0-9._-]"), "_").ifBlank { "CCCP_Insurance_Policy.pdf" }
      val request = DownloadManager.Request(Uri.parse(url)).apply {
        setTitle(safeName)
        setDescription("Downloading CCCP Insurance Policy")
        setMimeType(mimeType.ifBlank { "application/pdf" })
        if (token.isNotBlank()) {
          addRequestHeader("Authorization", "Bearer $token")
        }
        setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
        setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, safeName)
      }
      val dm = context.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
      val downloadId = dm.enqueue(request)
      promise.resolve(downloadId.toString())
    } catch (e: Exception) {
      promise.reject("DOWNLOAD_ERROR", e.message ?: "Unable to download policy document.")
    }
  }

  companion object {
    private const val CHANNEL_ID = "cccp_alerts"
  }
}
