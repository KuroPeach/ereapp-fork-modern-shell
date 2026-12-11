package io.github.kuroppeach.erefork;

import android.os.Build;
import android.os.Bundle;
import android.view.Window;
import android.view.WindowManager;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(WindowPlugin.class);
        registerPlugin(SafPlugin.class);
        super.onCreate(savedInstanceState);

        // 补上 eeip:// 协议：上游 PC 版由 Electron 主进程处理，
        // 安卓没有主进程，不注册的话道具图标/服装/战役背景全部加载不出来。
        installGameAssetInterceptor();

        enableImmersiveMode();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enableImmersiveMode();
        }
    }

    /**
     * 给 WebView 挂上 eeip:// 拦截器。
     *
     * Capacitor 的 Bridge 在 super.onCreate 之后才建好 WebView，
     * 所以这里拿到的 bridge.getWebView() 是可用的。
     * 保留原有 WebViewClient 的行为（shouldOverrideUrlLoading 等），
     * 只额外接管 shouldInterceptRequest。
     */
    private void installGameAssetInterceptor() {
        if (bridge == null) {
            return;
        }
        WebView webView = bridge.getWebView();
        if (webView == null) {
            return;
        }
        // 必须继承 BridgeWebViewClient 而不是普通 WebViewClient，
        // 否则 Capacitor 的插件桥（Saf/Window 等）会全部失效。
        webView.setWebViewClient(new com.getcapacitor.BridgeWebViewClient(bridge) {
            @Override
            public WebResourceResponse shouldInterceptRequest(
                    WebView view, WebResourceRequest request) {
                if (GameAssetInterceptor.matches(request)) {
                    WebResourceResponse res = GameAssetInterceptor.intercept(
                            getContentResolver(), request.getUrl());
                    if (res != null) {
                        return res;
                    }
                }
                return super.shouldInterceptRequest(view, request);
            }
        });
    }

    private void enableImmersiveMode() {
        Window window = getWindow();
        WindowCompat.setDecorFitsSystemWindows(window, false);

        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(window, window.getDecorView());
        if (controller != null) {
            controller.hide(WindowInsetsCompat.Type.systemBars());
            controller.setSystemBarsBehavior(
                    WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams params = window.getAttributes();
            params.layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            window.setAttributes(params);
        }
    }
}
