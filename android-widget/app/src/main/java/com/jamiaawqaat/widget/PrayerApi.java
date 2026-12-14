package com.jamiaawqaat.widget;

import android.content.Context;
import android.content.SharedPreferences;
import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import org.json.JSONObject;

/** HTTPS AlAdhan prayer times for selected coordinates and calculation settings. */
public final class PrayerApi {
    private PrayerApi() {}
    public static Map<String,String> fetch(Context context, LocalDate date) throws Exception {
        SharedPreferences prefs=WidgetPreferences.prefs(context);
        String key = "cache:" + date + ":" + WidgetPreferences.latitude(context)
            + ":" + WidgetPreferences.longitude(context) + ":" + WidgetPreferences.method(context)
            + ":" + WidgetPreferences.school(context);
        String cache = prefs.getString(key,null);
        if(cache!=null) {
            try { return parse(new JSONObject(cache)); }
            catch(Exception invalid) { prefs.edit().remove(key).apply(); }
        }
        String url=String.format(Locale.US,
            "https://api.aladhan.com/v1/timings/%s?latitude=%.6f&longitude=%.6f&method=%d&school=%d",
            date.format(PrayerClock.API_DATE),WidgetPreferences.latitude(context),
            WidgetPreferences.longitude(context),WidgetPreferences.method(context),
            WidgetPreferences.school(context));
        HttpURLConnection con=(HttpURLConnection)new URL(url).openConnection();
        con.setConnectTimeout(10000);
        con.setReadTimeout(10000);
        con.setRequestProperty("Accept","application/json");
        try {
            if(con.getResponseCode()!=200) throw new IllegalStateException("API HTTP "+con.getResponseCode());
            StringBuilder response=new StringBuilder();
            try(InputStream input=con.getInputStream();
                BufferedReader reader=new BufferedReader(new InputStreamReader(input,StandardCharsets.UTF_8))) {
                String line; while((line=reader.readLine())!=null) response.append(line);
            }
            JSONObject json=new JSONObject(response.toString());
            if(json.optInt("code")!=200) throw new IllegalStateException("Prayer API response invalid");
            JSONObject data=json.getJSONObject("data");
            String zone=data.getJSONObject("meta").optString("timezone","");
            if(!zone.isEmpty() && !zone.equals("Asia/Kolkata")) throw new IllegalStateException("Unexpected timezone");
            JSONObject times=data.getJSONObject("timings");
            Map<String,String> out=parse(times);
            prefs.edit().putString(key,times.toString()).apply();
            return out;
        } finally { con.disconnect(); }
    }
    private static Map<String,String> parse(JSONObject times) throws Exception {
        Map<String,String> parsed=new LinkedHashMap<>();
        for(String name:PrayerClock.NAMES) {
            String raw=times.optString(name,"");
            if(!raw.matches("^([01][0-9]|2[0-3]):[0-5][0-9].*"))
                throw new IllegalStateException("Invalid "+name+" time");
            parsed.put(name,raw.substring(0,5));
        }
        return parsed;
    }
}
