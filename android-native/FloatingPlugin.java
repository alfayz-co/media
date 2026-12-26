package com.alfayz.app;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "Floating")
public class FloatingPlugin extends Plugin {
    static final String PREFS = "alfayz_floating";

    static boolean isAuto(Context c) { return c.getSharedPreferences(PREFS, 0).getBoolean("auto", true); }

    static boolean granted(Context c) { return Build.VERSION.SDK_INT < 23 || Settings.canDrawOverlays(c); }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject();
        r.put("granted", granted(getContext()));
        r.put("auto", isAuto(getContext()));
        r.put("supported", true);
        call.resolve(r);
    }

    @PluginMethod
    public void setAuto(PluginCall call) {
        boolean on = call.getBoolean("on", true);
        getContext().getSharedPreferences(PREFS, 0).edit().putBoolean("auto", on).apply();
        status(call);
    }

    @PluginMethod
    public void requestPermission(PluginCall call) {
        if (!granted(getContext()) && Build.VERSION.SDK_INT >= 23) {
            Intent i = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getContext().getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            try { getContext().startActivity(i); } catch (Exception e) {
                Intent j = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION);
                j.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try { getContext().startActivity(j); } catch (Exception ignored) {}
            }
        }
        status(call);
    }

    @PluginMethod
    public void openNow(PluginCall call) {
        if (!granted(getContext())) { call.reject("no_permission"); return; }
        String url = call.getString("url");
        FloatingService.start(getContext(), url);
        getActivity().runOnUiThread(() -> getActivity().moveTaskToBack(true));
        call.resolve();
    }
}
