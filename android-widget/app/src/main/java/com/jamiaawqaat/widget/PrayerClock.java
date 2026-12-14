package com.jamiaawqaat.widget;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZonedDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.Map;

/** Source-of-truth IST date and next-prayer calculation. Never count Sunrise as a prayer. */
public final class PrayerClock {
    public static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    public static final String[] NAMES = {"Fajr","Dhuhr","Asr","Maghrib","Isha"};
    public static final DateTimeFormatter API_DATE = DateTimeFormatter.ofPattern("dd-MM-uuuu");
    public static final DateTimeFormatter DISPLAY_TIME = DateTimeFormatter.ofPattern("h:mm a");
    public static final DateTimeFormatter HHMM = DateTimeFormatter.ofPattern("HH:mm");
    private PrayerClock() {}
    public static final class Upcoming {
        public final String name;
        public final ZonedDateTime when;
        public Upcoming(String name, ZonedDateTime when) { this.name = name; this.when = when; }
    }
    public static Upcoming next(Map<String,String> today, Map<String,String> tomorrow, ZonedDateTime moment) {
        ZonedDateTime now = moment.withZoneSameInstant(INDIA);
        LocalDate day = now.toLocalDate();
        for (String prayer : NAMES) {
            String raw = today.get(prayer);
            if (raw == null) continue;
            ZonedDateTime event = ZonedDateTime.of(day,LocalTime.parse(raw,HHMM),INDIA);
            if (event.isAfter(now)) return new Upcoming(prayer,event);
        }
        String nextFajr = tomorrow.get("Fajr");
        if (nextFajr == null) return null;
        return new Upcoming("Fajr",ZonedDateTime.of(day.plusDays(1),LocalTime.parse(nextFajr,HHMM),INDIA));
    }
    public static String display(String time) {
        if (time == null) return "--:--";
        try { return LocalTime.parse(time,HHMM).format(DISPLAY_TIME); }
        catch (RuntimeException error) { return "--:--"; }
    }
}
