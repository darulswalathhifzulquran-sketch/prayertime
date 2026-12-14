import { describe, expect, it } from "vitest";
import { answerAppQuestion, detectHelpLang, helpGreeting } from "./awqaat-help";
import type { Timings } from "./prayer";

const times: Timings = {
  Fajr: "05:10", Sunrise: "06:27", Dhuhr: "12:20",
  Asr: "15:46", Maghrib: "18:08", Isha: "19:31",
};
const ctx = {
  location: "Tirur",
  times,
  h12: true,
  nextKey: "Asr" as const,
  nextRemainingSeconds: 3900,
  nextTomorrow: false,
};
describe("AWQAAT assistant grounding", () => {
  it("renders initial app guidance in each supported language", () => {
    for (const lang of ["ml", "en", "ar"] as const) expect(helpGreeting(lang).length).toBeGreaterThan(40);
  });
  it("detects Arabic and Malayalam rather than the UI language", () => {
    expect(detectHelpLang("എനിക്ക് GPS വേണം", "en")).toBe("ml");
    expect(detectHelpLang("كيف أستخدم Qibla", "en")).toBe("ar");
  });
  it("uses live prayer times, not invented times", () => {
    const reply = answerAppQuestion("Fajr time", ctx, "ml");
    expect(reply.topic).toBe("specific-time");
    expect(reply.text).toContain("5:10 AM");
    expect(reply.text).toContain("Tirur");
  });
  it("gives a full schedule only from supplied times", () => {
    const reply = answerAppQuestion("today's prayer times", ctx, "en");
    expect(reply.topic).toBe("all-times");
    expect(reply.text).toContain("Dhuhr: 12:20 PM");
    expect(reply.text).toContain("Isha: 7:31 PM");
  });
  it("shows the next prayer and countdown", () => {
    const reply = answerAppQuestion("അടുത്ത നിസ്കാരം", ctx, "en");
    expect(reply.topic).toBe("next");
    expect(reply.text).toContain("01:05:00");
  });
  it("explains widget needs an Android companion, not just PWA install", () => {
    const reply = answerAppQuestion("home screen widget", ctx, "en");
    expect(reply.topic).toBe("widget");
    expect(reply.text).toMatch(/APK/i);
  });
  it("does not invent times when the schedule has not loaded", () => {
    const reply = answerAppQuestion("Asr time", { location: "Tirur" }, "en");
    expect(reply.topic).toBe("specific-time");
    expect(reply.text).not.toContain("3:46");
  });
  it("does not pretend to know unrelated app details", () => {
    const reply = answerAppQuestion("quantum entanglement", {}, "en");
    expect(reply.topic).toBe("unknown");
    expect(reply.text).toContain("Which");
  });
  it("answers the exact Manglish Reminders question from mobile instead of generic fallback", () => {
    const question = "Reminders enganeyaanu work aakunnath?";
    expect(detectHelpLang(question, "en")).toBe("ml");
    const reply = answerAppQuestion(question, ctx, "en");
    expect(reply.topic).toBe("notifications");
    expect(reply.text).toContain("Reminders tab");
    expect(reply.text).toContain("Fajr");
    expect(reply.text).not.toContain("ഏത് feature");
  });
  it("recognizes plural Reminders and Notifications in regular English", () => {
    expect(answerAppQuestion("How do Reminders work?", ctx, "en").topic).toBe("notifications");
    expect(answerAppQuestion("How can I enable notifications?", ctx, "en").topic).toBe("notifications");
    expect(answerAppQuestion("How do prayer reminders work?", ctx, "en").topic).toBe("notifications");
  });
  it("keeps direct prayer-time lookup intact", () => {
    expect(answerAppQuestion("today's prayer times", ctx, "en").topic).toBe("all-times");
    expect(answerAppQuestion("Asr time", ctx, "en").text).toContain("3:46 PM");
  });
  it("helps with Qibla permissions", () => {
    const reply = answerAppQuestion("ഖിബ്ല എങ്ങനെ?", ctx, "ml");
    expect(reply.topic).toBe("qibla");
    expect(reply.text).toContain("Qibla");
  });
});
