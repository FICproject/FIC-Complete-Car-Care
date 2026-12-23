package com.cccpcustomer

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.os.Build
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeHost
import com.facebook.react.ReactPackage
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.load
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.facebook.react.defaults.DefaultReactNativeHost
import com.facebook.react.soloader.OpenSourceMergedSoMapping
import com.facebook.soloader.SoLoader

class MainApplication : Application(), ReactApplication {

  override val reactNativeHost: ReactNativeHost =
      object : DefaultReactNativeHost(this) {
        override fun getPackages(): List<ReactPackage> =
            PackageList(this).packages.apply {
              add(CccpNotificationPackage())
            }

        override fun getJSMainModuleName(): String = "index"

        override fun getUseDeveloperSupport(): Boolean = BuildConfig.DEBUG

        override val isNewArchEnabled: Boolean = BuildConfig.IS_NEW_ARCHITECTURE_ENABLED
        override val isHermesEnabled: Boolean = BuildConfig.IS_HERMES_ENABLED
      }

  override val reactHost: ReactHost
    get() = getDefaultReactHost(applicationContext, reactNativeHost)

  override fun onCreate() {
    super.onCreate()
    createNotificationChannels()
    SoLoader.init(this, OpenSourceMergedSoMapping)
    if (BuildConfig.IS_NEW_ARCHITECTURE_ENABLED) {
      load()
    }
  }

  private fun createNotificationChannels() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val manager = getSystemService(NotificationManager::class.java) ?: return
      val urgentChannel = NotificationChannel(
        "fic_urgent_alerts",
        "FIC Urgent Alerts",
        NotificationManager.IMPORTANCE_HIGH
      ).apply {
        description = "Emergency roadside assistance and urgent service alerts"
        enableVibration(true)
        enableLights(true)
      }
      val operationsChannel = NotificationChannel(
        "fic_operations",
        "FIC Operations Updates",
        NotificationManager.IMPORTANCE_HIGH
      ).apply {
        description = "Booking updates, technician dispatch, and policy alerts"
        enableVibration(true)
      }
      val defaultChannel = NotificationChannel(
        "cccp_default",
        "CCCP Updates & Alerts",
        NotificationManager.IMPORTANCE_HIGH
      ).apply {
        description = "Default channel for customer service notifications"
        enableVibration(true)
      }
      manager.createNotificationChannel(urgentChannel)
      manager.createNotificationChannel(operationsChannel)
      manager.createNotificationChannel(defaultChannel)
    }
  }
}
