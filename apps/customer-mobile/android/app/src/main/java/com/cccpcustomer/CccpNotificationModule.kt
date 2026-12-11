package com.cccpcustomer

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.BitmapFactory
import android.os.Build
import androidx.core.app.NotificationCompat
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

  companion object {
    private const val CHANNEL_ID = "cccp_alerts"
  }
}
