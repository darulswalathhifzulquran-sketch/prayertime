package com.jamiaawqaat.widget;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;

public class LargePrayerWidget extends AppWidgetProvider {
    @Override public void onUpdate(Context c,AppWidgetManager m,int[] ids){ WidgetUpdates.refresh(c); }
    @Override public void onReceive(Context c,Intent intent){
        super.onReceive(c,intent);
        if(WidgetUpdates.REFRESH.equals(intent.getAction())) WidgetUpdates.refresh(c);
    }
}
