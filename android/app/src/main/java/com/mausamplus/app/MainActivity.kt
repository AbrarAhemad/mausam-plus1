package com.mausamplus.app

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.location.LocationManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.MediaStore
import android.provider.Settings
import android.view.View
import android.webkit.CookieManager
import android.webkit.GeolocationPermissions
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.ActivityResultLauncher
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.mausamplus.app.databinding.ActivityMainBinding
import com.mausamplus.app.network.NetworkMonitor
import com.mausamplus.app.notifications.NotificationHelper
import com.mausamplus.app.utils.PermissionUtils
import com.mausamplus.app.webview.MausamWebChromeClient
import com.mausamplus.app.webview.MausamWebViewClient
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class MainActivity : AppCompatActivity() {

    private lateinit var binding: ActivityMainBinding
    private lateinit var networkMonitor: NetworkMonitor
    private lateinit var notificationHelper: NotificationHelper

    // Geolocation Callback state
    private var pendingGeoOrigin: String? = null
    private var pendingGeoCallback: GeolocationPermissions.Callback? = null

    // File Chooser state
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var cameraPhotoUri: Uri? = null

    // Launchers
    private lateinit var locationPermissionLauncher: ActivityResultLauncher<Array<String>>
    private lateinit var notificationPermissionLauncher: ActivityResultLauncher<String>
    private lateinit var fileChooserLauncher: ActivityResultLauncher<Intent>

    override fun onCreate(savedInstanceState: Bundle?) {
        // 1. Install Android 12+ Splash Screen
        installSplashScreen()

        super.onCreate(savedInstanceState)

        // 2. Setup ViewBinding and Window Insets (Edge-to-Edge)
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)

        WindowCompat.setDecorFitsSystemWindows(window, false)
        ViewCompat.setOnApplyWindowInsetsListener(binding.mainRoot) { _, insets ->
            val statusInsets = insets.getInsets(WindowInsetsCompat.Type.statusBars())
            val navInsets = insets.getInsets(WindowInsetsCompat.Type.navigationBars())
            binding.mainRoot.setPadding(0, statusInsets.top, 0, navInsets.bottom)
            insets
        }

        // 3. Initialize Services
        networkMonitor = NetworkMonitor(this)
        notificationHelper = NotificationHelper(this)

        // 4. Register Activity Launchers
        setupPermissionLaunchers()
        setupFileChooserLauncher()

        // 5. Configure WebView
        setupWebView(savedInstanceState)

        // 6. Configure Swipe Refresh & Retry Button
        setupUIInteractions()

        // 7. Setup Network Monitoring & Back Navigation
        setupNetworkMonitoring()
        setupBackNavigation()

        // 8. Request Notification Permission on Android 13+
        requestNotificationPermissionIfNeeded()
    }

    private fun setupWebView(savedInstanceState: Bundle?) {
        val webView = binding.webView
        val settings = webView.settings

        // Security & Compatibility Settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.loadsImagesAutomatically = true
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW // HTTPS ONLY
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true

        // Zoom Controls
        settings.setSupportZoom(true)
        settings.builtInZoomControls = true
        settings.displayZoomControls = false

        // Enable Cookies & Third-Party Cookies
        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(webView, true)

        // Setup Clients
        webView.webViewClient = MausamWebViewClient(
            context = this,
            onPageLoadStarted = {
                binding.swipeRefreshLayout.isRefreshing = true
            },
            onPageLoadFinished = {
                hideLoadingOverlay()
                binding.swipeRefreshLayout.isRefreshing = false
            },
            onErrorReceived = { errorMsg ->
                showNetworkError(errorMsg)
            }
        )

        webView.webChromeClient = MausamWebChromeClient(
            context = this,
            onProgressUpdate = { progress ->
                binding.progressIndicator.progress = progress
                if (progress >= 100) {
                    hideLoadingOverlay()
                }
            },
            onRequestGeolocation = { origin, callback ->
                handleGeolocationRequest(origin, callback)
            },
            onOpenFileChooser = { callback, params ->
                handleShowFileChooser(callback, params)
            }
        )

        // Restore state or load main URL
        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            if (networkMonitor.isOnline()) {
                webView.loadUrl(BuildConfig.MAUSAM_WEB_URL)
            } else {
                showNetworkError("No Internet Connection")
            }
        }
    }

    private fun setupUIInteractions() {
        binding.swipeRefreshLayout.setColorSchemeResources(R.color.brand_primary, R.color.brand_sky)
        binding.swipeRefreshLayout.setOnRefreshListener {
            if (networkMonitor.isOnline()) {
                binding.errorContainer.visibility = View.GONE
                binding.webView.reload()
            } else {
                binding.swipeRefreshLayout.isRefreshing = false
                Toast.makeText(this, getString(R.string.check_connection), Toast.LENGTH_SHORT).show()
            }
        }

        binding.btnRetry.setOnClickListener {
            if (networkMonitor.isOnline()) {
                binding.errorContainer.visibility = View.GONE
                binding.loadingContainer.visibility = View.VISIBLE
                binding.webView.loadUrl(BuildConfig.MAUSAM_WEB_URL)
            } else {
                Toast.makeText(this, getString(R.string.check_connection), Toast.LENGTH_SHORT).show()
            }
        }
    }

    private fun setupNetworkMonitoring() {
        networkMonitor.startMonitoring { isOnline ->
            runOnUiThread {
                if (isOnline && binding.errorContainer.visibility == View.VISIBLE) {
                    binding.errorContainer.visibility = View.GONE
                    binding.loadingContainer.visibility = View.VISIBLE
                    binding.webView.reload()
                }
            }
        }
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (binding.webView.canGoBack()) {
                    binding.webView.goBack()
                } else {
                    showExitConfirmationDialog()
                }
            }
        })
    }

    private fun showExitConfirmationDialog() {
        MaterialAlertDialogBuilder(this)
            .setTitle(getString(R.string.exit_title))
            .setMessage(getString(R.string.exit_message))
            .setPositiveButton(getString(R.string.exit_confirm)) { _, _ ->
                finish()
            }
            .setNegativeButton(getString(R.string.cancel), null)
            .show()
    }

    // ==========================================
    // Location & Geolocation Permission Handling
    // ==========================================
    private fun handleGeolocationRequest(origin: String, callback: GeolocationPermissions.Callback) {
        pendingGeoOrigin = origin
        pendingGeoCallback = callback

        if (PermissionUtils.hasLocationPermission(this)) {
            grantGeolocationAccess()
        } else {
            showLocationRationaleDialog()
        }
    }

    private fun showLocationRationaleDialog() {
        MaterialAlertDialogBuilder(this)
            .setTitle(getString(R.string.location_rationale_title))
            .setMessage(getString(R.string.location_rationale_message))
            .setIcon(R.drawable.ic_location)
            .setPositiveButton("Grant Access") { _, _ ->
                locationPermissionLauncher.launch(
                    arrayOf(
                        Manifest.permission.ACCESS_FINE_LOCATION,
                        Manifest.permission.ACCESS_COARSE_LOCATION
                    )
                )
            }
            .setNegativeButton(getString(R.string.cancel)) { _, _ ->
                denyGeolocationAccess()
            }
            .setCancelable(false)
            .show()
    }

    private fun grantGeolocationAccess() {
        val origin = pendingGeoOrigin
        val callback = pendingGeoCallback
        if (origin != null && callback != null) {
            checkGpsService()
            callback.invoke(origin, true, false)
        }
        pendingGeoOrigin = null
        pendingGeoCallback = null
    }

    private fun denyGeolocationAccess() {
        val origin = pendingGeoOrigin
        val callback = pendingGeoCallback
        if (origin != null && callback != null) {
            callback.invoke(origin, false, false)
        }
        pendingGeoOrigin = null
        pendingGeoCallback = null
    }

    private fun checkGpsService() {
        val locationManager = getSystemService(Context.LOCATION_SERVICE) as LocationManager
        val isGpsEnabled = locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER) ||
                locationManager.isProviderEnabled(LocationManager.NETWORK_PROVIDER)

        if (!isGpsEnabled) {
            MaterialAlertDialogBuilder(this)
                .setTitle(getString(R.string.location_disabled_title))
                .setMessage(getString(R.string.location_disabled_message))
                .setPositiveButton(getString(R.string.settings)) { _, _ ->
                    startActivity(Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS))
                }
                .setNegativeButton(getString(R.string.cancel), null)
                .show()
        }
    }

    private fun setupPermissionLaunchers() {
        locationPermissionLauncher = registerForActivityResult(
            ActivityResultContracts.RequestMultiplePermissions()
        ) { permissions ->
            val fineGranted = permissions[Manifest.permission.ACCESS_FINE_LOCATION] ?: false
            val coarseGranted = permissions[Manifest.permission.ACCESS_COARSE_LOCATION] ?: false

            if (fineGranted || coarseGranted) {
                grantGeolocationAccess()
            } else {
                denyGeolocationAccess()
                if (!shouldShowRequestPermissionRationale(Manifest.permission.ACCESS_FINE_LOCATION)) {
                    showSettingsDialog()
                } else {
                    Toast.makeText(this, getString(R.string.location_denied_permanent), Toast.LENGTH_LONG).show()
                }
            }
        }

        notificationPermissionLauncher = registerForActivityResult(
            ActivityResultContracts.RequestPermission()
        ) { /* Granted or denied handling */ }
    }

    private fun showSettingsDialog() {
        MaterialAlertDialogBuilder(this)
            .setTitle(getString(R.string.location_rationale_title))
            .setMessage(getString(R.string.location_denied_permanent))
            .setPositiveButton(getString(R.string.settings)) { _, _ ->
                val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                    data = Uri.fromParts("package", packageName, null)
                }
                startActivity(intent)
            }
            .setNegativeButton(getString(R.string.cancel), null)
            .show()
    }

    private fun requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED
            ) {
                notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
        }
    }

    // ==========================================
    // File Chooser & Camera Capture Handling
    // ==========================================
    private fun setupFileChooserLauncher() {
        fileChooserLauncher = registerForActivityResult(
            ActivityResultContracts.StartActivityForResult()
        ) { result ->
            if (filePathCallback == null) return@registerForActivityResult

            var results: Array<Uri>? = null
            if (result.resultCode == RESULT_OK) {
                val dataIntent = result.data
                if (dataIntent?.data != null) {
                    results = arrayOf(dataIntent.data!!)
                } else if (cameraPhotoUri != null) {
                    results = arrayOf(cameraPhotoUri!!)
                }
            }

            filePathCallback?.onReceiveValue(results)
            filePathCallback = null
            cameraPhotoUri = null
        }
    }

    private fun handleShowFileChooser(
        callback: ValueCallback<Array<Uri>>?,
        params: WebChromeClient.FileChooserParams?
    ): Boolean {
        filePathCallback?.onReceiveValue(null)
        filePathCallback = callback

        // Create Camera Capture Intent
        var takePictureIntent: Intent? = Intent(MediaStore.ACTION_IMAGE_CAPTURE)
        if (takePictureIntent?.resolveActivity(packageManager) != null) {
            val photoFile: File? = try {
                val timeStamp = SimpleDateFormat("yyyyMMdd_HHmmss", Locale.getDefault()).format(Date())
                val storageDir = getExternalFilesDir(android.os.Environment.DIRECTORY_PICTURES)
                File.createTempFile("JPEG_${timeStamp}_", ".jpg", storageDir)
            } catch (ex: Exception) {
                null
            }

            if (photoFile != null) {
                cameraPhotoUri = FileProvider.getUriForFile(
                    this,
                    "$packageName.fileprovider",
                    photoFile
                )
                takePictureIntent.putExtra(MediaStore.EXTRA_OUTPUT, cameraPhotoUri)
            } else {
                takePictureIntent = null
            }
        }

        // File Selection Intent
        val contentSelectionIntent = Intent(Intent.ACTION_GET_CONTENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "*/*"
        }

        val intentArray: Array<Intent> = takePictureIntent?.let { arrayOf(it) } ?: emptyArray()

        val chooserIntent = Intent(Intent.ACTION_CHOOSER).apply {
            putExtra(Intent.EXTRA_INTENT, contentSelectionIntent)
            putExtra(Intent.EXTRA_TITLE, "Select File or Take Photo")
            putExtra(Intent.EXTRA_INITIAL_INTENTS, intentArray)
        }

        try {
            fileChooserLauncher.launch(chooserIntent)
        } catch (e: Exception) {
            filePathCallback = null
            return false
        }
        return true
    }

    // ==========================================
    // UI Loading & Error Transitions
    // ==========================================
    private fun hideLoadingOverlay() {
        if (binding.loadingContainer.visibility == View.VISIBLE) {
            binding.loadingContainer.animate()
                .alpha(0f)
                .setDuration(300)
                .withEndAction {
                    binding.loadingContainer.visibility = View.GONE
                    binding.loadingContainer.alpha = 1f
                }
        }
    }

    private fun showNetworkError(errorMessage: String) {
        binding.loadingContainer.visibility = View.GONE
        binding.swipeRefreshLayout.isRefreshing = false
        binding.errorContainer.visibility = View.VISIBLE
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        binding.webView.saveState(outState)
    }

    override fun onDestroy() {
        networkMonitor.stopMonitoring()
        binding.webView.destroy()
        super.onDestroy()
    }
}
