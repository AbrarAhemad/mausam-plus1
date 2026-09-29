package com.mausamplus.app.webview

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.net.http.SslError
import android.webkit.SslErrorHandler
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import com.mausamplus.app.BuildConfig

class MausamWebViewClient(
    private val context: Context,
    private val onPageLoadStarted: () -> Unit,
    private val onPageLoadFinished: () -> Unit,
    private val onErrorReceived: (errorMessage: String) -> Unit
) : WebViewClient() {

    private val trustedHost = BuildConfig.MAUSAM_DOMAIN

    override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
        val url = request?.url ?: return false
        val host = url.host ?: ""
        val scheme = url.scheme ?: ""

        // Handle custom URL schemes (tel:, mailto:, geo:, whatsapp:)
        if (scheme == "tel" || scheme == "mailto" || scheme == "geo" || scheme == "whatsapp") {
            try {
                val intent = Intent(Intent.ACTION_VIEW, url)
                context.startActivity(intent)
            } catch (_: Exception) {
            }
            return true
        }

        // Allow internal navigation within MAUSAM+ domain
        if (host.equals(trustedHost, ignoreCase = true) || host.endsWith(".vercel.app")) {
            return false
        }

        // Open external links in system browser / external application
        return try {
            val intent = Intent(Intent.ACTION_VIEW, url)
            context.startActivity(intent)
            true
        } catch (e: Exception) {
            false
        }
    }

    override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
        super.onPageStarted(view, url, favicon)
        onPageLoadStarted()
    }

    override fun onPageFinished(view: WebView?, url: String?) {
        super.onPageFinished(view, url)
        onPageLoadFinished()
    }

    override fun onReceivedError(
        view: WebView?,
        request: WebResourceRequest?,
        error: WebResourceError?
    ) {
        super.onReceivedError(view, request, error)
        if (request?.isForMainFrame == true) {
            val description = error?.description?.toString() ?: "Network error occurred"
            onErrorReceived(description)
        }
    }

    override fun onReceivedSslError(
        view: WebView?,
        handler: SslErrorHandler?,
        error: SslError?
    ) {
        // SECURITY REQUIREMENT: Never bypass SSL certificate errors
        handler?.cancel()
        onErrorReceived("SSL Certificate Verification Failed")
    }
}
