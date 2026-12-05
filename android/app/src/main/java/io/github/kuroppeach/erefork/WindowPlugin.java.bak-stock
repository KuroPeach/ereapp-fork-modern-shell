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
                activity.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);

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
