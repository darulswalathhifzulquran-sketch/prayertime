package com.jamiaawqaat.widget;

import android.Manifest;
import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.location.Location;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;

/** Native companion controls both widget sizes; the existing PWA remains untouched. */
public class MainActivity extends Activity {
    private static final String SITE="https://screenshot-match-main.vercel.app/";
    private static final int[] METHODS={1,3,4,5,2};
    private static final String[] METHOD_LABELS={
        "Karachi · University of Islamic Sciences",
        "Muslim World League",
        "Umm Al-Qura · Makkah",
        "Egyptian General Authority of Survey",
        "Islamic Society of North America"
    };
    private EditText place,lat,lng;
    private Spinner method,school;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(7,24,39));
        getWindow().setNavigationBarColor(Color.rgb(7,24,39));
        ScrollView scroll=new ScrollView(this);
        LinearLayout root=new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(22),dp(32),dp(22),dp(32));
        root.setBackgroundColor(Color.rgb(7,24,39));
        scroll.addView(root);setContentView(scroll);
        label(root,"JAMIA AWQAAT",26,Color.WHITE,true);
        label(root,"PRAYER TIMES · HOME SCREEN WIDGETS",12,Color.rgb(153,206,191),true);
        gap(root,14);
        label(root,"Two clean widgets. Next Prayer (2×2) and All Prayer Times (4×2). Prayer calculations use your chosen location.",14,Color.rgb(208,224,229),false);
        gap(root,18);
        label(root,"Location & calculation",18,Color.WHITE,true);
        place=field(root,"City / location label",WidgetPreferences.location(this),false);
        lat=field(root,"Latitude",String.valueOf(WidgetPreferences.latitude(this)),true);
        lng=field(root,"Longitude",String.valueOf(WidgetPreferences.longitude(this)),true);
        label(root,"Prayer calculation method",13,Color.rgb(208,224,229),true);
        method=spinner(root,METHOD_LABELS);
        int id=WidgetPreferences.method(this);
        for(int i=0;i<METHODS.length;i++)if(METHODS[i]==id)method.setSelection(i);
        label(root,"Asr Madhab",13,Color.rgb(208,224,229),true);
        school=spinner(root,new String[]{"Shafi'i (standard)","Hanafi"});
        school.setSelection(WidgetPreferences.school(this));
        button(root,"Save settings & refresh",this::save,true);
        button(root,"Use current device location",this::useGps,false);
        gap(root,18);
        label(root,"Add to Home Screen",18,Color.WHITE,true);
        button(root,"Add Next Prayer widget · 2×2",()->pin(SmallPrayerWidget.class),true);
        button(root,"Add Full Prayer Times widget · 4×2",()->pin(LargePrayerWidget.class),false);
        button(root,"Open JAMIA AWQAAT",()->startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(SITE))),false);
        gap(root,10);
        label(root,"Widget installation requires this native Android application. Browser-installed PWAs do not expose Android Home Screen widgets. The launcher asks you to approve adding a widget.",12,Color.rgb(162,184,192),false);
        label(root,"Default location is Malappuram district HQ reference — not your exact GPS. Widget settings are separate from the website settings. Internet is needed for first prayer times.",12,Color.rgb(162,184,192),false);
    }
    private int dp(int n){return (int)(getResources().getDisplayMetrics().density*n+.5f);}
    private void gap(LinearLayout root,int n){android.view.View v=new android.view.View(this);root.addView(v,new LinearLayout.LayoutParams(1,dp(n)));}
    private void label(LinearLayout root,String s,int size,int color,boolean bold){
        TextView v=new TextView(this);
        v.setText(s);v.setTextSize(size);v.setTextColor(color);
        v.setGravity(Gravity.START);
        if(bold)v.setTypeface(null,1);
        v.setPadding(0,dp(5),0,dp(7));root.addView(v);
    }
    private GradientDrawable fill(int color){
        GradientDrawable d=new GradientDrawable();d.setColor(color);d.setCornerRadius(dp(12));return d;
    }
    private EditText field(LinearLayout root,String label,String value,boolean numeric){
        label(root,label,13,Color.rgb(210,229,232),true);
        EditText v=new EditText(this);v.setSingleLine(true);
        v.setText(value);v.setTextColor(Color.WHITE);v.setTextSize(15);
        v.setSelectAllOnFocus(true);
        v.setPadding(dp(13),dp(9),dp(13),dp(9));
        if(numeric)v.setInputType(android.text.InputType.TYPE_CLASS_NUMBER|android.text.InputType.TYPE_NUMBER_FLAG_DECIMAL|android.text.InputType.TYPE_NUMBER_FLAG_SIGNED);
        v.setBackground(fill(Color.rgb(19,47,59)));
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,dp(48));lp.setMargins(0,0,0,dp(12));root.addView(v,lp);
        return v;
    }
    private Spinner spinner(LinearLayout root,String[] choices){
        Spinner v=new Spinner(this);
        ArrayAdapter<String> adapter=new ArrayAdapter<>(this,android.R.layout.simple_spinner_item,choices);
        adapter.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        v.setAdapter(adapter);
        v.setBackground(fill(Color.rgb(37,80,87)));
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,dp(50));lp.setMargins(0,0,0,dp(12));root.addView(v,lp);
        return v;
    }
    private void button(LinearLayout root,String title,Runnable click,boolean accent){
        Button b=new Button(this);b.setAllCaps(false);b.setText(title);
        b.setTextColor(Color.WHITE);b.setTextSize(14);
        b.setBackgroundTintList(ColorStateList.valueOf(accent?Color.rgb(40,132,114):Color.rgb(31,69,81)));
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,dp(51));lp.setMargins(0,dp(4),0,dp(5));root.addView(b,lp);
        b.setOnClickListener(v->click.run());
    }
    private void save(){
        try{
            double a=Double.parseDouble(lat.getText().toString().trim()),b=Double.parseDouble(lng.getText().toString().trim());
            int m=METHODS[method.getSelectedItemPosition()],sc=school.getSelectedItemPosition();
            String name=place.getText().toString().trim();
            if(!Double.isFinite(a)||!Double.isFinite(b)||a<6||a>39||b<68||b>98||name.isEmpty())throw new IllegalArgumentException();
            WidgetPreferences.save(this,a,b,name,m,sc);
            WidgetUpdates.refresh(this);
            Toast.makeText(this,"Saved · refreshing prayer times",Toast.LENGTH_SHORT).show();
        }catch(Exception e){Toast.makeText(this,"Please enter a valid location",Toast.LENGTH_LONG).show();}
    }
    private void useGps(){
        if(checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)!=PackageManager.PERMISSION_GRANTED
                && checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)!=PackageManager.PERMISSION_GRANTED){
            requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION,Manifest.permission.ACCESS_COARSE_LOCATION},42);
            return;
        }
        try{
            LocationManager lm=(LocationManager)getSystemService(LOCATION_SERVICE);
            Location loc=lm.getLastKnownLocation(LocationManager.NETWORK_PROVIDER);
            Location gps=lm.getLastKnownLocation(LocationManager.GPS_PROVIDER);
            if(gps!=null&&(loc==null||gps.getTime()>loc.getTime()))loc=gps;
            if(loc==null||System.currentTimeMillis()-loc.getTime()>15*60_000L){
                Toast.makeText(this,"No recent GPS fix. Enable device location and retry.",Toast.LENGTH_LONG).show();return;
            }
            lat.setText(String.valueOf(loc.getLatitude()));
            lng.setText(String.valueOf(loc.getLongitude()));
            place.setText("Device location · ±"+Math.round(loc.getAccuracy())+"m");
            save();
        }catch(SecurityException e){Toast.makeText(this,"Location permission required",Toast.LENGTH_LONG).show();}
    }
    @Override public void onRequestPermissionsResult(int requestCode,String[] permissions,int[] grants){
        super.onRequestPermissionsResult(requestCode,permissions,grants);
        if(requestCode!=42)return;
        boolean granted=false;for(int g:grants)if(g==PackageManager.PERMISSION_GRANTED)granted=true;
        if(granted)useGps();
        else Toast.makeText(this,"Location denied · manual coordinates remain available",Toast.LENGTH_LONG).show();
    }
    private void pin(Class<?> providerClass){
        AppWidgetManager am=getSystemService(AppWidgetManager.class);
        if(am==null||!am.isRequestPinAppWidgetSupported()){
            Toast.makeText(this,"Home Screen → Widgets → JAMIA AWQAAT",Toast.LENGTH_LONG).show();return;
        }
        boolean requested=am.requestPinAppWidget(new ComponentName(this,providerClass),null,null);
        if(!requested)Toast.makeText(this,"Use the launcher widget picker",Toast.LENGTH_SHORT).show();
    }
}
