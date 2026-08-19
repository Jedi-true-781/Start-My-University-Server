package com.server.utils;

import org.bukkit.ChatColor;

import java.util.List;
import java.util.stream.Collectors;

/**
 * Utility for translating '&' color codes and stripping color from strings.
 */
public final class ColorUtil {

    private ColorUtil() {
    }

    public static String colorize(String message) {
        if (message == null) {
            return "";
        }
        return ChatColor.translateAlternateColorCodes('&', message);
    }

    public static List<String> colorize(List<String> messages) {
        return messages.stream().map(ColorUtil::colorize).collect(Collectors.toList());
    }

    public static String strip(String message) {
        if (message == null) {
            return "";
        }
        return ChatColor.stripColor(colorize(message));
    }

    public static String replacePlaceholders(String message, String... replacements) {
        if (message == null) {
            return "";
        }
        String result = message;
        for (int i = 0; i + 1 < replacements.length; i += 2) {
            result = result.replace("{" + replacements[i] + "}", replacements[i + 1]);
        }
        return colorize(result);
    }
}
