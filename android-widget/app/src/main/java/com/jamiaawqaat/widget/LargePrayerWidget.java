package com.jamiaawqaat.widget;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;

public class LargePrayerWidget extends AppWidgetProvider {
    @Override public void onUpdate(Context c,AppWidgetManager m,int[] ids){ WidgetUpdates.refresh(c); }
    @Override public void onReceive(Context c,Intent intent){
        String action=intent.getAction();
        if (AppWidgetManager.ACTION_APPWIDGET_UPDATE.equals(action) || WidgetUpdates.REFRESH.equals(action)) {
            WidgetUpdates.refresh(c, goAsync());
            return;
        }
        super.onReceive(c,intent);
    }
}
