package smp.core;

import org.bukkit.ChatColor;

/**
 * Small text helper shared across the whole plugin: translates '&amp;'
 * color codes (the standard Bukkit convention players and admins
 * already expect from editing messages.yml) and does simple
 * {placeholder} substitution. Deliberately tiny rather than a full
 * templating engine - this project values readable config files over
 * clever formatting syntax.
 */
public final class Text {

    private Text() {
    }

    public static String colorize(String message) {
        if (message == null) {
            return "";
        }
        return ChatColor.translateAlternateColorCodes('&', message);
    }

    /**
     * Replaces {key} placeholders with values from the given pairs, then
     * colorizes the result. Example: replace("Hi {player}!", "player", "Steve").
     */
    public static String replace(String template, String... keyValuePairs) {
        if (template == null) {
            return "";
        }
        String result = template;
        for (int i = 0; i + 1 < keyValuePairs.length; i += 2) {
            result = result.replace("{" + keyValuePairs[i] + "}", keyValuePairs[i + 1]);
        }
        return colorize(result);
    }
}
