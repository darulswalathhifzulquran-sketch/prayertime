package com.jamiaawqaat.widget;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;
import java.time.LocalDate;
import java.time.ZonedDateTime;
import java.util.Collections;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** RemoteViews updates occur off the main thread. Android can delay battery-limited updates. */
public final class WidgetUpdates {
    public static final String REFRESH="com.jamiaawqaat.widget.REFRESH";
    private static final ExecutorService POOL=Executors.newSingleThreadExecutor();
    private WidgetUpdates() {}
    public static void refresh(Context context) { refresh(context, null); }

    /**
     * A widget update is delivered as a broadcast. Hold the broadcast
     * with goAsync() until remote network + RemoteViews updates finish,
     * otherwise Android may kill the process immediately after onReceive.
     */
    public static void refresh(Context context, BroadcastReceiver.PendingResult pending) {
        Context app=context.getApplicationContext();
        POOL.execute(() -> {
            try {
                Map<String,String> today=null, tomorrow=Collections.emptyMap();
                String error=null;
                LocalDate date=ZonedDateTime.now(PrayerClock.INDIA).toLocalDate();
                try {
                    today=PrayerApi.fetch(app,date);
                    try { tomorrow=PrayerApi.fetch(app,date.plusDays(1)); }
                    catch(Exception ignore) { /* today's times still useful */ }
                } catch(Exception failed) { error="Prayer times unavailable · retry"; }
                render(app,today,tomorrow,error);
            } finally {
                if(pending!=null) pending.finish();
            }
        });
    }
    private static void render(Context context, Map<String,String> today,
                               Map<String,String> tomorrow, String error) {
        AppWidgetManager manager=AppWidgetManager.getInstance(context);
        PrayerClock.Upcoming next=today==null?null:
            PrayerClock.next(today,tomorrow,ZonedDateTime.now(PrayerClock.INDIA));
        if(next!=null) scheduleTransition(context,next);
        String location=WidgetPreferences.location(context);
        updateKind(context,manager,new ComponentName(context,SmallPrayerWidget.class),false,today,next,location,error);
        updateKind(context,manager,new ComponentName(context,LargePrayerWidget.class),true,today,next,location,error);
    }
    private static void scheduleTransition(Context c,PrayerClock.Upcoming next) {
        AlarmManager am=(AlarmManager)c.getSystemService(Context.ALARM_SERVICE);
        if(am==null) return;
        Intent intent=new Intent(c,SmallPrayerWidget.class).setAction(REFRESH);
        PendingIntent pending=PendingIntent.getBroadcast(c,31415,intent,
            PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        long when=next.when.toInstant().toEpochMilli()+5000L;
        if(when>System.currentTimeMillis()) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,when,pending);
    }
    private static void updateKind(Context context,AppWidgetManager manager,ComponentName provider,boolean large,
                                   Map<String,String> today,PrayerClock.Upcoming next,String location,String error) {
        for(int widgetId:manager.getAppWidgetIds(provider)){
            RemoteViews v=new RemoteViews(context.getPackageName(),
                large?R.layout.widget_large:R.layout.widget_small);
            v.setTextViewText(R.id.widget_city,location);
            if(large){
                v.setTextViewText(R.id.widget_next,next==null
                    ? error!=null?error:"Next prayer unavailable"
                    : "NEXT · "+next.name+" · "+next.when.toLocalTime().format(PrayerClock.DISPLAY_TIME));
                int[] ids={R.id.time_fajr,R.id.time_dhuhr,R.id.time_asr,R.id.time_maghrib,R.id.time_isha};
                for(int i=0;i<PrayerClock.NAMES.length;i++)
                    v.setTextViewText(ids[i],today==null?"--:--":
                        today.get(PrayerClock.NAMES[i]));
            } else {
                v.setTextViewText(R.id.widget_next,next==null?"Unavailable":next.name);
                v.setTextViewText(R.id.widget_next_time,next==null?"--:--":
                    next.when.toLocalTime().format(PrayerClock.DISPLAY_TIME));
            }
            v.setTextViewText(R.id.widget_footer,error==null
                ?"Asia/Kolkata · tap to open":"Offline · refresh when online");
            Intent site=new Intent(Intent.ACTION_VIEW,
                Uri.parse("https://screenshot-match-main.vercel.app/"));
            site.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            PendingIntent open=PendingIntent.getActivity(context,widgetId,site,
                PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
            v.setOnClickPendingIntent(R.id.widget_root,open);
            if(large){
                Intent refresh=new Intent(context,LargePrayerWidget.class).setAction(REFRESH);
                PendingIntent action=PendingIntent.getBroadcast(context,widgetId+20000,refresh,
                    PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
                v.setOnClickPendingIntent(R.id.widget_refresh,action);
            }
            manager.updateAppWidget(widgetId,v);
        }
    }
}
