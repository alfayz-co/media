package com.alfayz.app;

import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import com.getcapacitor.BridgeActivity;

// الشاشة المصغرة: لما تخرج من التطبيق (زرار الهوم أو تسحب لفوق) بتظهر نافذة صغيرة فيها نفس الصفحة اللي كنت فاتحها
public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(FloatingPlugin.class);
        super.onCreate(savedInstanceState);
    }

    @Override
    protected void onUserLeaveHint() {
        super.onUserLeaveHint();
        if (!FloatingPlugin.isAuto(this) || FloatingService.running) return;
        if (Build.VERSION.SDK_INT >= 23 && !Settings.canDrawOverlays(this)) return;
        String url = null;
        try { url = getBridge().getWebView().getUrl(); } catch (Exception ignored) {}
        FloatingService.start(this, url);
    }

    @Override
    public void onResume() {
        super.onResume();
        String back = FloatingService.lastUrl;
        boolean was = FloatingService.running;
        if (was) stopService(new Intent(this, FloatingService.class));
        // لو فتحت صفحة تانية من الشاشة المصغرة، التطبيق يرجع عليها
        if (was && back != null && back.startsWith("https://")) {
            try {
                String cur = getBridge().getWebView().getUrl();
                if (cur == null || !cur.equals(back)) getBridge().getWebView().loadUrl(back);
            } catch (Exception ignored) {}
        }
        FloatingService.lastUrl = null;
    }
}
