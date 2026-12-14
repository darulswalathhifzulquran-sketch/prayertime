package com.jamiaawqaat.widget;

import android.content.Context;
import android.content.SharedPreferences;

/** No location is silently presented as exact device GPS. */
public final class WidgetPreferences {
    private static final String STORE = "jamia_awqaat_widget";
    private WidgetPreferences() {}
    static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(STORE, Context.MODE_PRIVATE);
    }
    public static double latitude(Context c) {
        return Double.longBitsToDouble(prefs(c).getLong("lat", Double.doubleToRawLongBits(11.0510)));
    }
    public static double longitude(Context c) {
        return Double.longBitsToDouble(prefs(c).getLong("lng", Double.doubleToRawLongBits(76.0711)));
    }
    public static String location(Context c) {
        return prefs(c).getString("location", "Malappuram · HQ reference");
    }
    public static int method(Context c) { return prefs(c).getInt("method", 1); }
    public static int school(Context c) { return prefs(c).getInt("school", 0); }
    public static void save(Context c, double lat, double lng, String place, int method, int school) {
        prefs(c).edit()
            .putLong("lat", Double.doubleToRawLongBits(lat))
            .putLong("lng", Double.doubleToRawLongBits(lng))
            .putString("location", place.trim())
            .putInt("method", method)
            .putInt("school", school)
            .apply();
    }
}
