package com.mausamplus.app

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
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
import android.webkit.PermissionRequest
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
import com.google.android.material.button.MaterialButton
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
    private lateinit var sharedPreferences: SharedPreferences

    // Geolocation Callback state
    private var pendingGeoOrigin: String? = null
    private var pendingGeoCallback: GeolocationPermissions.Callback? = null

    // Audio Permission Request state
    private var pendingAudioWebPermissionRequest: PermissionRequest? = null

    // File Chooser state
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var cameraPhotoUri: Uri? = null

    // Launchers
    private lateinit var locationPermissionLauncher: ActivityResultLauncher<Array<String>>
    private lateinit var notificationPermissionLauncher: ActivityResultLauncher<String>
    private lateinit var audioPermissionLauncher: ActivityResultLauncher<String>
    private lateinit var fileChooserLauncher: ActivityResultLauncher<Intent>

    // Profile & View Selector State
    private var activeProfile: String = PROFILE_DEFAULT
    private var activeView: String = VIEW_WEATHER

    companion object {
        private const val PREFS_NAME = "mausam_settings"
        private const val KEY_PROFILE = "selected_profile"
        private const val KEY_VIEW = "selected_view"

        // Profile Options
        const val PROFILE_DEFAULT = "DEFAULT"
        const val PROFILE_TRAVELLER = "TRAVELLER"
        const val PROFILE_FARMER = "FARMER"
        const val PROFILE_CUSTOM = "CUSTOM"

        // View Options
        const val VIEW_WEATHER = "WEATHER"
        const val VIEW_HEAT_HEALTH = "HEAT_HEALTH"
        const val VIEW_MAP = "MAP"
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        // 1. Install Splash Screen
        installSplashScreen()

        super.onCreate(savedInstanceState)

        // 2. ViewBinding and Edge-to-Edge window setup
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)

        WindowCompat.setDecorFitsSystemWindows(window, false)
        ViewCompat.setOnApplyWindowInsetsListener(binding.mainRoot) { _, insets ->
            val statusInsets = insets.getInsets(WindowInsetsCompat.Type.statusBars())
            val navInsets = insets.getInsets(WindowInsetsCompat.Type.navigationBars())
            binding.mainRoot.setPadding(0, statusInsets.top, 0, navInsets.bottom)
            insets
        }

        // 3. Services & Shared Preferences Initialization
        networkMonitor = NetworkMonitor(this)
        notificationHelper = NotificationHelper(this)
        sharedPreferences = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

        // 4. Register Activity Launchers
        setupPermissionLaunchers()
        setupFileChooserLauncher()

        // 5. Configure WebView
        setupWebView(savedInstanceState)

        // 6. Setup Native Popup Controls & Profile/View Selectors
        setupNativePopupControls()

        // 7. Setup Interactions, Network Monitor & Back Button
        setupUIInteractions()
        setupNetworkMonitoring()
        setupBackNavigation()

        // 8. Request Notification Permission if needed
        requestNotificationPermissionIfNeeded()
    }

    // ==========================================
    // Native Popup & Profile/View Selectors
    // ==========================================
    private fun setupNativePopupControls() {
        // Load saved preferences
        activeProfile = sharedPreferences.getString(KEY_PROFILE, PROFILE_DEFAULT) ?: PROFILE_DEFAULT
        activeView = sharedPreferences.getString(KEY_VIEW, VIEW_WEATHER) ?: VIEW_WEATHER

        updateProfileSelectionUI(activeProfile)
        updateViewSelectionUI(activeView)

        // Scrim click to dismiss popup
        binding.popupScrim.setOnClickListener {
            hidePopupOverlay()
        }

        // Close button click to dismiss
        binding.btnClosePopup.setOnClickListener {
            hidePopupOverlay()
        }

        // Profile Option Button Click Listeners
        val profileMap = mapOf(
            PROFILE_DEFAULT to binding.btnProfileDefault,
            PROFILE_TRAVELLER to binding.btnProfileTraveller,
            PROFILE_FARMER to binding.btnProfileFarmer,
            PROFILE_CUSTOM to binding.btnProfileCustom
        )

        profileMap.forEach { (profileKey, button) ->
            button.setOnClickListener {
                selectProfile(profileKey)
            }
        }

        // View Option Button Click Listeners
        val viewMap = mapOf(
            VIEW_WEATHER to binding.btnViewWeather,
            VIEW_HEAT_HEALTH to binding.btnViewHeatHealth,
            VIEW_MAP to binding.btnViewMap
        )

        viewMap.forEach { (viewKey, button) ->
            button.setOnClickListener {
                selectView(viewKey)
            }
        }
    }

    inner class AndroidBridge {
        @android.webkit.JavascriptInterface
        fun openControls() {
            runOnUiThread {
                showPopupOverlay()
            }
        }
    }

    private fun showPopupOverlay() {
        binding.popupOverlay.visibility = View.VISIBLE
        binding.popupOverlay.alpha = 0f
        binding.popupOverlay.animate()
            .alpha(1f)
            .setDuration(200)
            .start()
    }

    private fun hidePopupOverlay() {
        if (binding.popupOverlay.visibility == View.VISIBLE) {
            binding.popupOverlay.animate()
                .alpha(0f)
                .setDuration(150)
                .withEndAction {
                    binding.popupOverlay.visibility = View.GONE
                    binding.popupOverlay.alpha = 1f
                }
                .start()
        }
    }

    private fun togglePopupOverlay() {
        if (binding.popupOverlay.visibility == View.VISIBLE) {
            hidePopupOverlay()
        } else {
            showPopupOverlay()
        }
    }

    private fun selectProfile(profile: String) {
        activeProfile = profile
        sharedPreferences.edit().putString(KEY_PROFILE, profile).apply()
        updateProfileSelectionUI(profile)
        triggerWebsiteProfile(profile)

        val profileName = when (profile) {
            PROFILE_TRAVELLER -> "Traveller"
            PROFILE_FARMER -> "Farmer"
            PROFILE_CUSTOM -> "Custom"
            else -> "Default"
        }
        Toast.makeText(this, "Profile set to: $profileName", Toast.LENGTH_SHORT).show()
    }

    private fun selectView(view: String) {
        activeView = view
        sharedPreferences.edit().putString(KEY_VIEW, view).apply()
        updateViewSelectionUI(view)

        val tabId = when (view) {
            VIEW_HEAT_HEALTH -> "intelligence"
            VIEW_MAP -> "gis"
            else -> "dashboard"
        }
        triggerWebsiteTab(tabId)

        val viewName = when (view) {
            VIEW_HEAT_HEALTH -> "Heat Health"
            VIEW_MAP -> "Map"
            else -> "Weather"
        }
        Toast.makeText(this, "View set to: $viewName", Toast.LENGTH_SHORT).show()
    }

    private fun updateProfileSelectionUI(selectedProfile: String) {
        val profiles = mapOf(
            PROFILE_DEFAULT to binding.btnProfileDefault,
            PROFILE_TRAVELLER to binding.btnProfileTraveller,
            PROFILE_FARMER to binding.btnProfileFarmer,
            PROFILE_CUSTOM to binding.btnProfileCustom
        )

        profiles.forEach { (key, button) ->
            styleOptionButton(button, isSelected = (key == selectedProfile))
        }
    }

    private fun updateViewSelectionUI(selectedView: String) {
        val views = mapOf(
            VIEW_WEATHER to binding.btnViewWeather,
            VIEW_HEAT_HEALTH to binding.btnViewHeatHealth,
            VIEW_MAP to binding.btnViewMap
        )

        views.forEach { (key, button) ->
            styleOptionButton(button, isSelected = (key == selectedView))
        }
    }

    private fun styleOptionButton(button: MaterialButton, isSelected: Boolean) {
        if (isSelected) {
            button.setBackgroundColor(ContextCompat.getColor(this, R.color.brand_primary))
            button.setTextColor(ContextCompat.getColor(this, R.color.surface_light))
            button.strokeWidth = 0
        } else {
            button.setBackgroundColor(ContextCompat.getColor(this, R.color.surface_light))
            button.setTextColor(ContextCompat.getColor(this, R.color.text_primary))
            button.strokeColor = ContextCompat.getColorStateList(this, R.color.card_stroke)
            button.strokeWidth = 2
        }
    }

    // ==========================================
    // JS Injection & Website Control Handlers
    // ==========================================
    private fun injectHideWebsiteControlsScript() {
        val jsCssScript = """
            (function() {
                try {
                    var styleId = 'android-apk-clean-style';
                    if (!document.getElementById(styleId)) {
                        var style = document.createElement('style');
                        style.id = styleId;
                        style.innerHTML = `
                            /* Hide lower nav tabs and profiles bar from header */
                            header nav,
                            header div.mt-3.pt-2-5, 
                            header div[class*="border-t"], 
                            header div[class*="border-t"][class*="flex-col"], 
                            header div[class*="border-t"][class*="justify-between"] { 
                                display: none !important; 
                            }
                            
                            /* Hide top Controls button if present */
                            #top-controls-btn {
                                display: none !important;
                            }

                            /* Hide App APK download link */
                            a[href*="mausam-plus.apk"] { 
                                display: none !important; 
                            }

                            /* Hide API Diagnostics button in Android APK */
                            header button[title*="Diagnostics"], 
                            header button[title*="API"] { 
                                display: none !important; 
                            }
                            
                            /* Hide website footer */
                            footer { 
                                display: none !important; 
                            }
                        `;
                        (document.head || document.documentElement).appendChild(style);
                    }
                    
                    function cleanAndAdjustUI() {
                        try {
                            // 1. Hide top MAUSAM MITRA AI button under header logo
                            var allButtons = document.querySelectorAll('header button, header a');
                            allButtons.forEach(function(btn) {
                                if (btn.textContent && (btn.textContent.includes('MAUSAM MITRA') || btn.textContent.includes('MITRA AI'))) {
                                    btn.style.setProperty('display', 'none', 'important');
                                }
                            });

                            // 2. Disable tap event on MAUSAM+ logo so it does nothing
                            var brandDiv = document.querySelector('header div[class*="flex items-center gap-3"]') || 
                                           document.querySelector('header a[href="/"]') ||
                                           document.querySelector('header div[class*="cursor-pointer"]');
                            if (brandDiv) {
                                brandDiv.style.pointerEvents = 'none';
                            }

                            // 3. Move GPS/location section directly below the header element
                            var headerElement = document.querySelector('header');
                            if (headerElement && headerElement.parentNode) {
                                var gpsCandidates = document.querySelectorAll('div, section, article');
                                var gpsSection = null;
                                for (var i = 0; i < gpsCandidates.length; i++) {
                                    var el = gpsCandidates[i];
                                    var txt = el.textContent || '';
                                    if (txt.includes('Viewing') || txt.includes('Refresh GPS') || txt.includes('Search city')) {
                                        var candidate = el;
                                        while (candidate.parentElement && candidate.parentElement !== document.body && candidate.parentElement.tagName !== 'HEADER' && candidate.parentElement.tagName !== 'MAIN') {
                                            candidate = candidate.parentElement;
                                        }
                                        if (candidate !== headerElement && !candidate.contains(headerElement)) {
                                            gpsSection = candidate;
                                            break;
                                        }
                                    }
                                }
                                if (gpsSection && gpsSection.parentNode && headerElement.nextSibling !== gpsSection) {
                                    headerElement.parentNode.insertBefore(gpsSection, headerElement.nextSibling);
                                }
                            }

                            // 4. Restore purple Controls button directly below Header row on the LEFT side
                            if (!document.getElementById('android-controls-btn-wrapper')) {
                                var headerEl = document.querySelector('header');
                                if (headerEl && headerEl.parentNode) {
                                    var btnWrapper = document.createElement('div');
                                    btnWrapper.id = 'android-controls-btn-wrapper';
                                    btnWrapper.style.cssText = 'padding: 10px 16px 6px 16px; background-color: transparent; text-align: left; box-sizing: border-box; width: 100%;';
                                    
                                    var btn = document.createElement('button');
                                    btn.id = 'android-controls-btn';
                                    btn.type = 'button';
                                    btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-right:6px;vertical-align:middle;"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path><circle cx="12" cy="12" r="3"></circle></svg><span style="vertical-align:middle;">Controls</span>';
                                    btn.style.cssText = 'display: inline-flex; align-items: center; background: linear-gradient(135deg, #863BFF 0%, #6C2BD9 100%); color: #FFFFFF; font-weight: 700; font-size: 14px; padding: 9px 20px; border-radius: 24px; border: none; cursor: pointer; box-shadow: 0 4px 12px rgba(134,59,255,0.3); font-family: system-ui, -apple-system, sans-serif;';
                                    
                                    btn.onclick = function() {
                                        if (window.AndroidBridge && window.AndroidBridge.openControls) {
                                            window.AndroidBridge.openControls();
                                        }
                                    };
                                    
                                    btnWrapper.appendChild(btn);
                                    headerEl.parentNode.insertBefore(btnWrapper, headerEl.nextSibling);
                                }
                            }
                        } catch(e) {
                            console.error('cleanAndAdjustUI error:', e);
                        }
                    }

                    cleanAndAdjustUI();

                    if (!window.androidCleanObserver) {
                        window.androidCleanObserver = new MutationObserver(function() {
                            cleanAndAdjustUI();
                        });
                        window.androidCleanObserver.observe(document.body, { childList: true, subtree: true });
                    }
                } catch(err) {
                    console.error('injectHideWebsiteControlsScript error:', err);
                }
            })();
        """.trimIndent()

        binding.webView.evaluateJavascript(jsCssScript, null)
    }

    private fun triggerWebsiteTab(tabId: String) {
        val jsTabScript = """
            (function(targetTab) {
                var navButtons = document.querySelectorAll('header nav button');
                var tabMap = { 'dashboard': 0, 'intelligence': 1, 'gis': 2, 'municipal': 3 };
                var idx = tabMap[targetTab];
                if (navButtons && navButtons[idx]) {
                    navButtons[idx].click();
                    return 'CLICKED_INDEX';
                }
                for (var i = 0; i < navButtons.length; i++) {
                    var txt = navButtons[i].textContent.toLowerCase();
                    if ((targetTab === 'dashboard' && (txt.includes('weather') || txt.includes('dashboard') || txt.includes('मौसम'))) ||
                        (targetTab === 'intelligence' && (txt.includes('heat') || txt.includes('intelligence') || txt.includes('तापमान'))) ||
                        (targetTab === 'gis' && (txt.includes('map') || txt.includes('gis') || txt.includes('नक्शा')))) {
                        navButtons[i].click();
                        return 'CLICKED_TEXT';
                    }
                }
                return 'NOT_FOUND';
            })('$tabId');
        """.trimIndent()

        binding.webView.evaluateJavascript(jsTabScript, null)
    }

    private fun triggerWebsiteProfile(profileId: String) {
        val jsProfileScript = """
            (function(targetProf) {
                var profMap = { 'DEFAULT': 0, 'TRAVELLER': 1, 'FARMER': 2, 'CUSTOM': 3 };
                var profileButtons = document.querySelectorAll('header div.rounded-2xl button, header div[class*="rounded-2xl"] button');
                var idx = profMap[targetProf];
                if (profileButtons && profileButtons[idx]) {
                    profileButtons[idx].click();
                    return 'CLICKED_INDEX';
                }
                for (var i = 0; i < profileButtons.length; i++) {
                    var txt = profileButtons[i].textContent.toUpperCase();
                    if (txt.includes(targetProf)) {
                        profileButtons[i].click();
                        return 'CLICKED_TEXT';
                    }
                }
                try {
                    localStorage.setItem('mausam_plus_active_profile', targetProf);
                    window.dispatchEvent(new Event('storage'));
                } catch(e) {}
                return 'FALLBACK';
            })('$profileId');
        """.trimIndent()

        binding.webView.evaluateJavascript(jsProfileScript, null)
    }

    private fun applyInitialSavedStateToWebsite() {
        val tabId = when (activeView) {
            VIEW_HEAT_HEALTH -> "intelligence"
            VIEW_MAP -> "gis"
            else -> "dashboard"
        }
        triggerWebsiteTab(tabId)
        triggerWebsiteProfile(activeProfile)
    }

    // ==========================================
    // WebView Setup & Handlers
    // ==========================================
    private fun setupWebView(savedInstanceState: Bundle?) {
        val webView = binding.webView
        val settings = webView.settings

        // Security & Compatibility Settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        @Suppress("DEPRECATION")
        settings.databaseEnabled = true
        settings.loadsImagesAutomatically = true
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW // HTTPS ONLY
        settings.allowFileAccess = false
        settings.allowContentAccess = false
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true
        settings.mediaPlaybackRequiresUserGesture = false

        // Zoom Controls
        settings.setSupportZoom(true)
        settings.builtInZoomControls = true
        settings.displayZoomControls = false

        // Enable Cookies & Third-Party Cookies
        val cookieManager = CookieManager.getInstance()
        cookieManager.setAcceptCookie(true)
        cookieManager.setAcceptThirdPartyCookies(webView, true)

        // Add JavascriptInterface for native Controls popup bridge
        webView.addJavascriptInterface(AndroidBridge(), "AndroidBridge")

        // Setup Clients
        webView.webViewClient = MausamWebViewClient(
            context = this,
            onPageLoadStarted = {
                binding.swipeRefreshLayout.isRefreshing = true
                binding.topProgressIndicator.visibility = View.VISIBLE
                binding.topProgressIndicator.isIndeterminate = true
            },
            onPageLoadFinished = {
                hideLoadingOverlay()
                binding.swipeRefreshLayout.isRefreshing = false
                binding.topProgressIndicator.visibility = View.GONE

                // Inject CSS to hide website controls & apply saved initial state
                injectHideWebsiteControlsScript()
                applyInitialSavedStateToWebsite()
            },
            onErrorReceived = { errorMsg ->
                showNetworkError(errorMsg)
            }
        )

        webView.webChromeClient = MausamWebChromeClient(
            context = this,
            onProgressUpdate = { progress ->
                binding.progressIndicator.progress = progress
                binding.topProgressIndicator.isIndeterminate = false
                binding.topProgressIndicator.progress = progress
                if (progress >= 100) {
                    hideLoadingOverlay()
                    binding.topProgressIndicator.visibility = View.GONE
                }
            },
            onRequestGeolocation = { origin, callback ->
                handleGeolocationRequest(origin, callback)
            },
            onOpenFileChooser = { callback, params ->
                handleShowFileChooser(callback, params)
            },
            onRequestPermission = { request ->
                handleWebPermissionRequest(request)
            }
        )

        // Restore state or load main URL
        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            if (networkMonitor.isOnline()) {
                binding.loadingContainer.visibility = View.VISIBLE
                webView.loadUrl(BuildConfig.MAUSAM_WEB_URL)
            } else {
                showNetworkError("No Internet Connection")
            }
        }
    }

    // ==========================================
    // Web Permissions (Microphone / Audio Capture)
    // ==========================================
    private fun handleWebPermissionRequest(request: PermissionRequest) {
        val resources = request.resources ?: return
        var isAudioRequest = false
        for (res in resources) {
            if (res == PermissionRequest.RESOURCE_AUDIO_CAPTURE) {
                isAudioRequest = true
                break
            }
        }

        if (isAudioRequest) {
            if (PermissionUtils.hasAudioPermission(this)) {
                request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
            } else {
                pendingAudioWebPermissionRequest = request
                audioPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
            }
        } else {
            // Do not grant unrelated dangerous permissions
            request.deny()
        }
    }

    private fun showMicrophoneSettingsDialog() {
        MaterialAlertDialogBuilder(this)
            .setTitle("Microphone Permission Required")
            .setMessage("MAUSAM MITRA AI requires microphone access for voice input. Please enable microphone permission in App Settings.")
            .setPositiveButton(getString(R.string.settings)) { _, _ ->
                val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
                    data = Uri.fromParts("package", packageName, null)
                }
                startActivity(intent)
            }
            .setNegativeButton(getString(R.string.cancel), null)
            .show()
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
                // 1. If popup overlay is open, close popup first
                if (binding.popupOverlay.visibility == View.VISIBLE) {
                    hidePopupOverlay()
                    return
                }

                // 2. Otherwise navigate back in WebView history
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

        audioPermissionLauncher = registerForActivityResult(
            ActivityResultContracts.RequestPermission()
        ) { isGranted ->
            val pendingRequest = pendingAudioWebPermissionRequest
            if (pendingRequest != null) {
                if (isGranted) {
                    pendingRequest.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
                    Toast.makeText(this, "Microphone enabled", Toast.LENGTH_SHORT).show()
                } else {
                    pendingRequest.deny()
                    if (!shouldShowRequestPermissionRationale(Manifest.permission.RECORD_AUDIO)) {
                        showMicrophoneSettingsDialog()
                    } else {
                        Toast.makeText(this, "Microphone permission is required for voice input", Toast.LENGTH_SHORT).show()
                    }
                }
                pendingAudioWebPermissionRequest = null
            }
        }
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
        binding.topProgressIndicator.visibility = View.GONE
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
