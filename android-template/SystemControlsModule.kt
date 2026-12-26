package com.webviewmediashell

import android.content.Context
import android.content.pm.ActivityInfo
import android.media.AudioManager
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil

class SystemControlsModule(
    reactContext: ReactApplicationContext
) : ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "SystemControls"

    @ReactMethod
    fun getBrightness(promise: Promise) {
        val activity = reactApplicationContext.currentActivity
        if (activity == null) {
            promise.resolve(0.7)
            return
        }
        UiThreadUtil.runOnUiThread {
            try {
                val raw = activity.window.attributes.screenBrightness
                val normalized = if (raw < 0f) 0.7 else raw.toDouble().coerceIn(0.0, 1.0)
                promise.resolve(normalized)
            } catch (e: Exception) {
                promise.resolve(0.7)
            }
        }
    }

    @ReactMethod
    fun setBrightness(level: Double) {
        val activity = reactApplicationContext.currentActivity ?: return
        val clamped = level.toFloat().coerceIn(0.01f, 1.0f)
        UiThreadUtil.runOnUiThread {
            try {
                val params = activity.window.attributes
                params.screenBrightness = clamped
                activity.window.attributes = params
            } catch (_: Exception) {
            }
        }
    }

    @ReactMethod
    fun getVolume(promise: Promise) {
        try {
            val audio = reactApplicationContext.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            val current = audio.getStreamVolume(AudioManager.STREAM_MUSIC).toDouble()
            val max = audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1).toDouble()
            promise.resolve((current / max).coerceIn(0.0, 1.0))
        } catch (e: Exception) {
            promise.resolve(0.5)
        }
    }

    @ReactMethod
    fun setVolume(level: Double) {
        try {
            val audio = reactApplicationContext.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            val max = audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1)
            val target = Math.round(level.coerceIn(0.0, 1.0) * max).toInt()
            audio.setStreamVolume(AudioManager.STREAM_MUSIC, target, 0)
        } catch (_: Exception) {
        }
    }

    @ReactMethod
    fun lockToLandscape() {
        val activity = reactApplicationContext.currentActivity ?: return
        UiThreadUtil.runOnUiThread {
            activity.requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
        }
    }

    @ReactMethod
    fun lockToPortrait() {
        val activity = reactApplicationContext.currentActivity ?: return
        UiThreadUtil.runOnUiThread {
            activity.requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT
        }
    }

    @ReactMethod
    fun setFullscreen(enabled: Boolean) {
        val activity = reactApplicationContext.currentActivity ?: return
        UiThreadUtil.runOnUiThread {
            try {
                val window = activity.window
                val controller = WindowCompat.getInsetsController(window, window.decorView)
                if (enabled) {
                    controller.systemBarsBehavior =
                        WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                    controller.hide(WindowInsetsCompat.Type.systemBars())
                } else {
                    controller.show(WindowInsetsCompat.Type.systemBars())
                }
            } catch (_: Exception) {
            }
        }
    }
}
