package com.alfayz.app;

import android.annotation.SuppressLint;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.util.DisplayMetrics;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

// نافذة صغيرة فوق أي تطبيق تاني، فيها نفس صفحة الفايز اللي كانت مفتوحة، وتقدر تتحكم فيها عادي
public class FloatingService extends Service {
    static volatile boolean running = false;
    static volatile String lastUrl = null;
    static final String HOME = "https://alfayz-co.github.io/media/gate.html";
    static final int GOLD = Color.parseColor("#D98E45"), DARK = Color.parseColor("#0D0C0B"), BAR = Color.parseColor("#1D1812");

    private WindowManager wm;
    private LinearLayout win;
    private FrameLayout bubble;
    private WebView web;
    private WindowManager.LayoutParams wp, bp;
    private float dp;

    static void start(Context c, String url) {
        Intent i = new Intent(c, FloatingService.class);
        i.putExtra("url", url);
        try {
            if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
        } catch (Exception ignored) {}
    }

    @Override public IBinder onBind(Intent intent) { return null; }

    private int px(float v) { return Math.round(v * dp); }

    private void foreground() {
        String ch = "floating";
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm != null && nm.getNotificationChannel(ch) == null) {
            NotificationChannel c = new NotificationChannel(ch, "الشاشة المصغرة", NotificationManager.IMPORTANCE_MIN);
            c.setShowBadge(false); nm.createNotificationChannel(c);
        }
        Intent open = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
        PendingIntent pi = PendingIntent.getActivity(this, 1, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, ch) : new Notification.Builder(this);
        Notification n = b.setSmallIcon(getApplicationInfo().icon).setContentTitle("الفايز").setContentText("الشاشة المصغرة شغالة. اضغط هنا ترجع للتطبيق.")
            .setContentIntent(pi).setOngoing(true).build();
        if (Build.VERSION.SDK_INT >= 34) startForeground(7, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else startForeground(7, n);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        try { foreground(); } catch (Exception ignored) {}
        if (running) return START_NOT_STICKY;
        running = true;
        dp = getResources().getDisplayMetrics().density;
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        String url = intent != null ? intent.getStringExtra("url") : null;
        if (url == null || !url.startsWith("https://")) url = HOME;
        lastUrl = url;
        try { build(url); } catch (Exception e) { stopSelf(); }
        return START_NOT_STICKY;
    }

    private int overlayType() { return Build.VERSION.SDK_INT >= 26 ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY : WindowManager.LayoutParams.TYPE_PHONE; }

    private TextView btn(String t) {
        TextView v = new TextView(this); v.setText(t); v.setTextColor(Color.WHITE); v.setTextSize(14); v.setGravity(Gravity.CENTER);
        GradientDrawable g = new GradientDrawable(); g.setColor(Color.parseColor("#2A231B")); g.setCornerRadius(px(7)); v.setBackground(g);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(px(30), px(26)); lp.setMarginStart(px(5)); v.setLayoutParams(lp);
        return v;
    }

    @SuppressLint({"SetJavaScriptEnabled", "ClickableViewAccessibility"})
    private void build(String url) {
        DisplayMetrics m = getResources().getDisplayMetrics();
        int W = Math.min(px(300), m.widthPixels - px(24)), H = Math.min(px(470), m.heightPixels - px(140));

        win = new LinearLayout(this); win.setOrientation(LinearLayout.VERTICAL);
        GradientDrawable bg = new GradientDrawable(); bg.setColor(DARK); bg.setCornerRadius(px(16)); bg.setStroke(px(1.5f), GOLD);
        win.setBackground(bg); win.setClipToOutline(true); win.setPadding(px(1.5f), px(1.5f), px(1.5f), px(1.5f));
        if (Build.VERSION.SDK_INT >= 21) win.setElevation(px(10));

        // الشريط اللي فوق: تسحب منه، والأزرار ⤢ يفتح التطبيق، — يصغّرها لدايرة، ✕ يقفلها
        LinearLayout bar = new LinearLayout(this); bar.setOrientation(LinearLayout.HORIZONTAL); bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setBackgroundColor(BAR); bar.setPadding(px(8), 0, px(6), 0); bar.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        bar.setLayoutParams(new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, px(36)));
        ImageView ic = new ImageView(this); ic.setImageResource(getApplicationInfo().icon);
        bar.addView(ic, new LinearLayout.LayoutParams(px(22), px(22)));
        TextView title = new TextView(this); title.setText("  الفايز  ⋮⋮"); title.setTextColor(Color.parseColor("#F0C27A")); title.setTextSize(13);
        bar.addView(title, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1));
        TextView full = btn("⤢"), mini = btn("—"), close = btn("✕");
        bar.addView(full); bar.addView(mini); bar.addView(close);
        win.addView(bar);

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setDatabaseEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
        web.setBackgroundColor(DARK);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl(); String host = u.getHost() == null ? "" : u.getHost();
                if ("https".equals(u.getScheme()) && (host.equals("alfayz-co.github.io") || host.endsWith(".supabase.co"))) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception ignored) {}
                return true;
            }
            @Override public void doUpdateVisitedHistory(WebView v, String u, boolean reload) { if (u != null && u.startsWith("https://")) lastUrl = u; }
        });
        win.addView(web, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1));

        // ركن تكبير وتصغير تحت
        LinearLayout foot = new LinearLayout(this); foot.setGravity(Gravity.CENTER_VERTICAL | Gravity.START); foot.setBackgroundColor(BAR);
        foot.setLayoutParams(new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, px(18)));
        TextView grip = new TextView(this); grip.setText("◣"); grip.setTextColor(GOLD); grip.setTextSize(14); grip.setPadding(px(6), 0, px(14), 0);
        foot.addView(grip); win.addView(foot);

        wp = new WindowManager.LayoutParams(W, H, overlayType(),
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH,
            PixelFormat.TRANSLUCENT);
        wp.gravity = Gravity.TOP | Gravity.START; wp.x = m.widthPixels - W - px(12); wp.y = px(90);
        wm.addView(win, wp);
        web.loadUrl(url);

        // الكتابة: النافذة تاخد الكيبورد لما تلمسها، وترجّعه للتطبيق التاني لما تلمس برّه
        web.setOnTouchListener((v, e) -> { if (e.getAction() == MotionEvent.ACTION_DOWN) focus(true); return false; });
        win.setOnTouchListener((v, e) -> { if (e.getAction() == MotionEvent.ACTION_OUTSIDE) focus(false); return false; });

        drag(bar, wp, win);
        grip.setOnTouchListener(new View.OnTouchListener() {
            float sx, sy; int sw, sh, sxPos;
            @Override public boolean onTouch(View v, MotionEvent e) {
                switch (e.getAction()) {
                    case MotionEvent.ACTION_DOWN: sx = e.getRawX(); sy = e.getRawY(); sw = wp.width; sh = wp.height; sxPos = wp.x; return true;
                    case MotionEvent.ACTION_MOVE:
                        int dx = (int) (e.getRawX() - sx), dy = (int) (e.getRawY() - sy);
                        int nw = Math.max(px(200), Math.min(m.widthPixels, sw - dx)), nh = Math.max(px(220), Math.min(m.heightPixels - px(60), sh + dy));
                        wp.x = sxPos + (sw - nw); wp.width = nw; wp.height = nh;
                        try { wm.updateViewLayout(win, wp); } catch (Exception ignored) {}
                        return true;
                }
                return false;
            }
        });
        full.setOnClickListener(v -> {
            Intent i = new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
            startActivity(i); stopSelf();
        });
        close.setOnClickListener(v -> { lastUrl = null; stopSelf(); });
        mini.setOnClickListener(v -> toBubble());
    }

    private void focus(boolean on) {
        if (win == null) return;
        int f = wp.flags;
        if (on) f &= ~WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE; else f |= WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE;
        if (f != wp.flags) { wp.flags = f; try { wm.updateViewLayout(win, wp); } catch (Exception ignored) {} }
    }

    @SuppressLint("ClickableViewAccessibility")
    private void drag(View handle, WindowManager.LayoutParams p, View target) {
        handle.setOnTouchListener(new View.OnTouchListener() {
            float sx, sy; int ox, oy; boolean moved;
            @Override public boolean onTouch(View v, MotionEvent e) {
                switch (e.getAction()) {
                    case MotionEvent.ACTION_DOWN: sx = e.getRawX(); sy = e.getRawY(); ox = p.x; oy = p.y; moved = false; return true;
                    case MotionEvent.ACTION_MOVE:
                        int dx = (int) (e.getRawX() - sx), dy = (int) (e.getRawY() - sy);
                        if (Math.abs(dx) > px(4) || Math.abs(dy) > px(4)) moved = true;
                        p.x = ox + dx; p.y = Math.max(0, oy + dy);
                        try { wm.updateViewLayout(target, p); } catch (Exception ignored) {}
                        return true;
                    case MotionEvent.ACTION_UP:
                        if (!moved) v.performClick();
                        return true;
                }
                return false;
            }
        });
    }

    // دايرة صغيرة على الجنب، تضغطها ترجع الشاشة
    @SuppressLint("ClickableViewAccessibility")
    private void toBubble() {
        if (bubble == null) {
            bubble = new FrameLayout(this);
            GradientDrawable g = new GradientDrawable(); g.setShape(GradientDrawable.OVAL); g.setColor(DARK); g.setStroke(px(2.5f), GOLD);
            bubble.setBackground(g); if (Build.VERSION.SDK_INT >= 21) bubble.setElevation(px(8));
            ImageView ic = new ImageView(this); ic.setImageResource(getApplicationInfo().icon);
            FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(px(36), px(36), Gravity.CENTER); bubble.addView(ic, lp);
            bp = new WindowManager.LayoutParams(px(56), px(56), overlayType(),
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL, PixelFormat.TRANSLUCENT);
            bp.gravity = Gravity.TOP | Gravity.START; bp.x = px(6); bp.y = px(260);
            bubble.setOnClickListener(v -> fromBubble());
            drag(bubble, bp, bubble);
        }
        try { wm.removeView(win); } catch (Exception ignored) {}
        try { wm.addView(bubble, bp); } catch (Exception ignored) {}
    }

    private void fromBubble() {
        try { wm.removeView(bubble); } catch (Exception ignored) {}
        try { wm.addView(win, wp); } catch (Exception ignored) {}
    }

    @Override
    public void onDestroy() {
        running = false;
        try { if (bubble != null && bubble.isAttachedToWindow()) wm.removeView(bubble); } catch (Exception ignored) {}
        try { if (win != null && win.isAttachedToWindow()) wm.removeView(win); } catch (Exception ignored) {}
        try { if (web != null) web.destroy(); } catch (Exception ignored) {}
        super.onDestroy();
    }
}
