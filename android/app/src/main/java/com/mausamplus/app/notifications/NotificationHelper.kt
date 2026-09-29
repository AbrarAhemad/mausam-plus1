package com.mausamplus.app.notifications

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.core.app.NotificationCompat
import com.mausamplus.app.MainActivity
import com.mausamplus.app.R
import com.mausamplus.app.utils.PermissionUtils

class NotificationHelper(private val context: Context) {

    companion object {
        const val CHANNEL_WEATHER_ALERTS = "weather_alerts_channel"
        const val CHANNEL_HEAT_ALERTS = "heat_alerts_channel"
        const val CHANNEL_GENERAL = "general_channel"
    }

    private val notificationManager =
        context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

    init {
        createNotificationChannels()
    }

    private fun createNotificationChannels() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val weatherChannel = NotificationChannel(
                CHANNEL_WEATHER_ALERTS,
                context.getString(R.string.channel_weather_name),
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = context.getString(R.string.channel_weather_desc)
                enableVibration(true)
            }

            val heatChannel = NotificationChannel(
                CHANNEL_HEAT_ALERTS,
                context.getString(R.string.channel_heat_name),
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = context.getString(R.string.channel_heat_desc)
                enableVibration(true)
            }

            val generalChannel = NotificationChannel(
                CHANNEL_GENERAL,
                context.getString(R.string.channel_general_name),
                NotificationManager.IMPORTANCE_DEFAULT
            ).apply {
                description = context.getString(R.string.channel_general_desc)
            }

            notificationManager.createNotificationChannels(
                listOf(weatherChannel, heatChannel, generalChannel)
            )
        }
    }

    fun sendNotification(
        id: Int,
        title: String,
        message: String,
        channelId: String = CHANNEL_WEATHER_ALERTS
    ) {
        if (!PermissionUtils.hasNotificationPermission(context)) return

        val intent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
        }

        val pendingIntent = PendingIntent.getActivity(
            context,
            id,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val builder = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.drawable.ic_mausam_logo)
            .setContentTitle(title)
            .setContentText(message)
            .setStyle(NotificationCompat.BigTextStyle().bigText(message))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent)

        notificationManager.notify(id, builder.build())
    }
}
