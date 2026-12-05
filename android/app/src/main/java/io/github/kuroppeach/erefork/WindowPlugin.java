package io.github.kuroppeach.erefork;

import android.app.Activity;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.content.res.Configuration;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "Window")
public class WindowPlugin extends Plugin {

    @PluginMethod()
    public void setOrientation(PluginCall call) {
        String value = call.getString("value");

        Activity activity = getActivity();

        if (value == null) {
            value = "1";
        }

        switch (value) {
            case "0":
                activity.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
                break;
            case "2":
                activity.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE);
                break;
            case "1":
                // UNSPECIFIED 是「交给系统决定」，系统关掉自动旋转就会一直竖屏。
                // 这里改用 FULL_SENSOR：忽略系统旋转开关、跟随重力感应四个方向，
                // 用户想锁屏仍可在游戏外自行设置。
                activity.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR);

        }

        call.resolve();
    }

    @PluginMethod
    public void isLandscape(PluginCall call) {
        int orientation = getActivity().getResources().getConfiguration().orientation;
        JSObject ret = new JSObject();
        ret.put("value", orientation == Configuration.ORIENTATION_LANDSCAPE);
        call.resolve(ret);
    }

    @PluginMethod
    public void getWebviewVersion(PluginCall call) {
        JSObject ret = new JSObject();
        try {
            ret.put("version", getContext().getPackageManager().getPackageInfo("com.google.android.webview", 0).versionCode);
        } catch (PackageManager.NameNotFoundException ignored) {
            ret.put("version", 0);
        }
        call.resolve(ret);
    }
}
