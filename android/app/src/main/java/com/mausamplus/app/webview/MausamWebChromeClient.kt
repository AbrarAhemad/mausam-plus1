package com.mausamplus.app.webview

import android.content.Context
import android.net.Uri
import android.webkit.GeolocationPermissions
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebView
import com.mausamplus.app.BuildConfig

class MausamWebChromeClient(
    private val context: Context,
    private val onProgressUpdate: (progress: Int) -> Unit,
    private val onRequestGeolocation: (origin: String, callback: GeolocationPermissions.Callback) -> Unit,
    private val onOpenFileChooser: (filePathCallback: ValueCallback<Array<Uri>>?, fileChooserParams: FileChooserParams?) -> Boolean,
    private val onRequestPermission: (request: PermissionRequest) -> Unit
) : WebChromeClient() {

    override fun onProgressChanged(view: WebView?, newProgress: Int) {
        super.onProgressChanged(view, newProgress)
        onProgressUpdate(newProgress)
    }

    override fun onGeolocationPermissionsShowPrompt(
        origin: String?,
        callback: GeolocationPermissions.Callback?
    ) {
        if (origin == null || callback == null) return

        val isTrustedOrigin = origin.contains(BuildConfig.MAUSAM_DOMAIN, ignoreCase = true) ||
                origin.contains("vercel.app", ignoreCase = true)

        if (!isTrustedOrigin) {
            callback.invoke(origin, false, false)
            return
        }

        onRequestGeolocation(origin, callback)
    }

    override fun onShowFileChooser(
        webView: WebView?,
        filePathCallback: ValueCallback<Array<Uri>>?,
        fileChooserParams: FileChooserParams?
    ): Boolean {
        return onOpenFileChooser(filePathCallback, fileChooserParams)
    }

    override fun onPermissionRequest(request: PermissionRequest?) {
        if (request == null) return
        onRequestPermission(request)
    }
}
